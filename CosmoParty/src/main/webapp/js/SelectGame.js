/* ==========================================================
   SelectGame.js  ゲーム選択画面
   ・この画面だけの話を持つ。カーソル移動・決定・戻るは baseMove.js の担当
   ・元は素のスクリプト（inline onclick ＋ 自前のカーソル配列）だったので、
     ほかの画面と同じ形（ES Module ＋ baseMove）に作り直した
   ・難易度のボタンは level テーブルの行ぶんサーブレットが描いてある。
     data-difficulty は level.id なので、そのまま /StartGame へ送る

   【操作の流れ】
     一覧（list）  … ↑↓ でゲームを選び、A で決定 → ポップアップが開く
                      B でモード選択へ戻る（baseMove の data-fwd-back）
                      準備中のゲームは disabled なのでカーソルが止まらない
     ポップアップ（popup）
                   … ↑↓ で 戻る / 難易度 / スタート を選ぶ
                      難易度を選ぶとスタートが押せるようになり、カーソルも移る
                      A でスタート → ポップアップを閉じてから /StartGame へ POST
                      B（または Esc）でポップアップを閉じる
   ・段階ごとに baseMove.set() の対象を入れ替えて、カーソルが回る範囲を
     その段階の項目だけに絞っている（Score.js と同じやり方）

   【サーバとのやりとり】
     ゲームと難易度を /StartGame へ POST する。サーバはセッションに入れて
     ゲームの画面へリダイレクトする（POST → Redirect → GET）。
     リダイレクトを挟むので、リロードで二重に始まることがない

   【コントローラが抜けたとき】
     通知を出すだけで、画面は動かさない。
     チーム内で「切断されても画面遷移はしない」と決めたため

   【HTML側の前提】
     .gameBtn[data-game]           … ゲームのボタン（data-fwd。準備中は disabled）
     .backBtn                      … 戻る（data-fwd data-fwd-back）
     #popupOverlay.active          … ポップアップの表示（CSSは display:none/flex）
     #popupTitle / #gameDescription… ポップアップに出す名前と説明
     #popupBack                    … ポップアップの戻る（data-fwd）
     .difficultyBtn[data-difficulty]… 難易度（data-fwd）。値は level.id
     #gameStart                    … スタート（data-fwd。初期は disabled）
     .movieArea[data-video]        … プレイ映像の枠。data-video は動画フォルダのURL
     #movie                        … プレイ映像（loop muted playsinline）

   【プレイ映像】
     video/<data-game>.mp4 を開いたゲームのぶんだけ読んで回す。
     ファイル名はボタンの data-game と同じにしてあるので、対応表は持たない
     （連打なら video/RapidTap.mp4。決まりは doc/README.md）。
     素材がまだ無いゲームは .movieArea に noMovie が付いたままになり、
     「プレイ映像／※後から追加」の文字が出る。mp4 を置けば、ここも
     JSPもCSSも触らずにそのゲームだけ映像に変わる
   ========================================================== */
"use strict"; //jsのモード
import * as GP from "./gamepadAPI.js";
import * as BM from "./baseMove.js";
import * as NT from "./notice.js";

/* ==========================================================
   ■ 要素の宣言
   ========================================================== */

/* ---- DOM要素宣言 ---- */
const gBtns = document.querySelectorAll(".gameBtn"); // ゲームのボタン
const back = document.querySelector(".backBtn"); // 戻る（モード選択へ）
const ovl = document.getElementById("popupOverlay"); // ポップアップの背景
const ttl = document.getElementById("popupTitle"); // ポップアップの見出し
const dsc = document.getElementById("gameDescription"); // ゲームの説明
const pBack = document.getElementById("popupBack"); // ポップアップの戻る
const lvBtns = document.querySelectorAll(".difficultyBtn"); // 難易度
const start = document.getElementById("gameStart"); // スタート
const area = document.querySelector(".movieArea"); // プレイ映像の枠
const mov = document.getElementById("movie"); // プレイ映像そのもの

/* ---- 変数・定数宣言 ---- */
// ゲームの名前と説明。data-game の値で引く
// ※ game テーブルにも名前はあるが、説明文を持つ列がまだ無いのでここに置く
const GAMES = {
  RapidTap: {
    name: "連打",
    description:
      "制限時間内にボタンを連打して、誰が一番多く隕石を破壊できるかを競うゲームです。",
  },

  Mind: {
    name: "心理戦",
    description:
      "プレイヤーが順番にロケットへ給油します。給油中にタンクが満タンになると、ロケットが爆破してそのプレイヤーは脱落します。最後まで生き残ったプレイヤーが勝利するゲームです。",
  },

  Obstacle: {
    name: "障害物避け",
    description:
      "迫りくる障害物を避けながら、最後まで生き残ることを目指すゲームです。",
  },

  ChickenRace: {
    name: "チキンレース",
    description:
      "限界ギリギリを見極めながら、誰が最も良いタイミングで隕石を破壊できるかを競うゲームです。",
  },

  QuickDraw: {
    name: "早打ち勝負",
    description:
      "画面上に隕石が飛来してきたらボタンを押して破壊しよう。たまにガスタンクや人が飛来するから間違えてボタンを押さないでね。",
  },

  ChoiceGame: {
    name: "二者択一",
    description: "表示された2つの選択肢から一方を選び、勝敗を競うゲームです。",
  },
};

const SELL = ".gameBtn, .backBtn"; // 一覧の段階でカーソルが回る項目
const SELP = ".popupBtn"; // ポップアップの段階でカーソルが回る項目

const PHL = "list"; // 段階: ゲーム一覧
const PHP = "popup"; // 段階: ポップアップ

const ACT = "active"; // ポップアップを出すときに付ける class
const CHS = "chosen"; // 選んだ難易度に付ける class
const NOMV = "noMovie"; // 映像の素材がまだ無いときに付ける class

const SURL = "StartGame"; // ゲームを始める先（サーブレット）

// コンテキストパス（/CosmoParty）。戻るの href から前を取る
const ROOT = back.getAttribute("href").replace(/\/[^/]*$/, "");

// 動画フォルダのURL（JSPが data-video で入れる）。
// 書き忘れたとき undefined がURLに混ざらないよう、空文字で受ける
const VDIR = area.dataset.video || "";

let pha = PHL; // 今の段階
let game = ""; // 選んだゲーム（data-game の値）
let lvid = ""; // 選んだ難易度（level.id）
let now = ""; // 今どのゲームの映像を読んでいるか（古い返事を見分ける）

/* ==========================================================
   ■ 初期化
   ========================================================== */

/* ----------------------------------------------------------
   init(): 画面を開いたときの準備
   1. Bボタンが来たときに呼ばれる関数を baseMove に登録する
      （Aボタンは baseMove の既定どおり click させるので、登録しない）
   2. コントローラが抜けたときに呼ばれる関数を登録する
   3. ゲーム一覧の段階から始める
   ※ 呼び出しはファイルの一番最後（下の「起動」）
   ---------------------------------------------------------- */
function init() {
  BM.onBack(bak); // 1.

  GP.onCut(cut); // 2.

  toList(); // 3.
}

/* ==========================================================
   ■ 段階の切り替え機能
   ========================================================== */

/* ----------------------------------------------------------
   toList(): ゲーム一覧の段階へ
   ・ポップアップを閉じて、選んでいたものを捨てる
   ・el を渡すと、そのゲームのボタンにカーソルを戻す
     （set() は先頭に置くので、そのあと移す）
   ---------------------------------------------------------- */
function toList(el) {
  pha = PHL;

  ovl.classList.remove(ACT);

  stop(); // 閉じたら止める。流したままだと、見えない所で回り続ける

  game = "";
  lvid = "";

  BM.set(SELL);
  if (el && el.offsetParent !== null) el.focus();
}

/* ----------------------------------------------------------
   toPopup(el): ポップアップの段階へ
   ・押されたゲームの名前と説明を入れてから開く
   ・難易度は選び直しにするので、毎回まっさらに戻す
     （前のゲームで選んだ難易度が残らないように）
   ---------------------------------------------------------- */
function toPopup(el) {
  const g = GAMES[el.dataset.game];
  if (!g) {
    NT.notice("このゲームの説明が見つかりませんでした。");
    return;
  }

  pha = PHP;
  game = el.dataset.game;
  lvid = "";

  ttl.textContent = g.name;
  dsc.textContent = g.description;

  lvBtns.forEach((b) => b.classList.remove(CHS));
  start.disabled = true; // 難易度を選ぶまで押せない

  ovl.classList.add(ACT);

  // 開いたゲームの映像に差し替えて回し始める
  movie(el.dataset.game);

  // 開いてからカーソルを集める（閉じている間は display:none で拾えない）
  BM.set(SELP);

  // 次に選ぶのは難易度なので、そこにカーソルを置く
  if (lvBtns.length > 0) lvBtns[0].focus();
}

/* ----------------------------------------------------------
   movie(gm): そのゲームのプレイ映像に差し替えて回し始める
   ・ファイル名は data-game と同じ（連打なら RapidTap.mp4）。対応表を
     別に持つと、ゲームが増えたとき2か所直すことになる
   ・まず noMovie に戻す。読めたら loadeddata で外れる（下のイベント）。
     逆向き（読めなかったら付ける）にすると、返事が来るまでの一瞬だけ
     何も映っていない黒い枠が見えてしまう
   ---------------------------------------------------------- */
function movie(gm) {
  area.classList.add(NOMV);
  now = gm; // 今どれを読んでいるか。古い返事を見分けるのに使う

  mov.pause();
  mov.removeAttribute("src"); // src="" は今のページを読みに行くので、消す
  mov.load(); // 前のゲームの絵と、読みかけを打ち切る

  mov.src = VDIR + gm + ".mp4";
  mov.play().catch(() => {}); // 自動再生を断られても画面は進める
}

/* ----------------------------------------------------------
   stop(): プレイ映像を止める
   ・次に開いたとき頭から始まるよう、位置も戻す
   ---------------------------------------------------------- */
function stop() {
  mov.pause();
  mov.currentTime = 0;
}

/* ==========================================================
   ■ 選択機能
   ========================================================== */

/* ----------------------------------------------------------
   toLv(el): 難易度を選ぶ
   ・スタートが押せるようになる＝カーソルの対象が増えるので集め直す
     （baseMove は disabled の項目を拾わないため）
   ・そのままスタートにカーソルを移す（選んだら次に押すものだから）
   ---------------------------------------------------------- */
function toLv(el) {
  lvid = el.dataset.difficulty;

  lvBtns.forEach((b) => b.classList.toggle(CHS, b === el));
  start.disabled = false;

  BM.set(SELP);
  start.focus();
}

/* ==========================================================
   ■ ボタンの受け取り機能（baseMove から呼ばれる）
   ========================================================== */

/* ----------------------------------------------------------
   bak(): Bボタン。true を返すと baseMove の既定の動きをしない
   ・ポップアップが開いている … 閉じて一覧へ戻る（1段階だけ戻る）
   ・一覧                    … baseMove に任せる（data-fwd-back でモード選択へ）
   ---------------------------------------------------------- */
function bak() {
  if (pha === PHP) {
    shut();
    return true;
  }
  return false;
}

/* ----------------------------------------------------------
   cut(p): 参加者のコントローラが抜けたとき
   ・知らせるだけで、画面は動かさない（切断で遷移はしない決まり）
   ---------------------------------------------------------- */
function cut(p) {
  NT.notice(
    `${p + 1}Pのコントローラが外れました。\n` +
      "つなぎ直すか、Bで戻ってやり直してください。",
  );
}

/* ==========================================================
   ■ 進行機能
   ========================================================== */

/* ----------------------------------------------------------
   shut(): ポップアップを閉じて、開いたときのゲームにカーソルを戻す
   ---------------------------------------------------------- */
function shut() {
  const el = btn(game);
  toList(el);
}

/* ----------------------------------------------------------
   btn(g): その data-game のボタン。無ければ null
   ---------------------------------------------------------- */
function btn(g) {
  for (const b of gBtns) {
    if (b.dataset.game === g) return b;
  }
  return null;
}

/* ----------------------------------------------------------
   send(): ゲームと難易度を /StartGame へ POST する
   ・POST なので form を作って送る（サーバが受け取ったあと、ゲームの画面へ
     リダイレクトする。aタグでは行けないので、ここだけ form を使う）
   ・押せない状態（難易度未選択）はボタン側で止めてあるが、念のため見る
   ・送る前にポップアップを閉じる。開いたまま出ていくと、ブラウザの戻るで
     この画面に戻ってきたときに、開きっぱなしの状態が復元されてしまう
     （閉じると game と lvid が空に戻るので、先に form へ入れておく）
   ---------------------------------------------------------- */
function send() {
  if (game === "" || lvid === "") {
    NT.notice("難易度を選んでください。");
    return;
  }

  const frm = document.createElement("form");
  frm.method = "POST";
  frm.action = ROOT + "/" + SURL;

  frm.appendChild(hide("game", game));
  frm.appendChild(hide("difficulty", lvid));

  document.body.appendChild(frm);

  shut(); // ポップアップを片付けてから進む

  frm.submit();
}

/* ----------------------------------------------------------
   hide(n, v): 送信用の hidden を1つ作る
   ---------------------------------------------------------- */
function hide(n, v) {
  const i = document.createElement("input");
  i.type = "hidden";
  i.name = n;
  i.value = v;
  return i;
}

/* ==========================================================
   ■ 切り替え機能
   ========================================================== */

/* ---- イベントリスナ ---- */
// ゲームのボタン（コントローラのAボタンも click になるので、ここに集まる）
gBtns.forEach((b) => {
  b.addEventListener("click", () => toPopup(b));
});

// 難易度
lvBtns.forEach((b) => {
  b.addEventListener("click", () => toLv(b));
});

// ポップアップの戻る
pBack.addEventListener("click", shut);

// スタート
start.addEventListener("click", send);

// 映像が読めた＝素材がある。文字を引っ込めて映像に場所を譲る。
// 閉じてすぐ別のゲームを開くと前のゲームの返事が後から届くので、
// 今読んでいるものと突き合わせてから外す
mov.addEventListener("loadeddata", () => {
  if (now === game) area.classList.remove(NOMV);
});

// 読めなかった＝素材がまだ無い（404）。「準備中」の見た目のままにする
mov.addEventListener("error", () => area.classList.add(NOMV));

// Esc でポップアップを閉じる（キーボードの人向け。Tab と Enter は素のまま使える）
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape" || pha !== PHP) return;
  e.preventDefault();
  shut();
});

/* ==========================================================
   ■ 監視ループ機能
   ========================================================== */

/* ----------------------------------------------------------
   loop(): 毎フレーム呼ばれる
   1. コントローラを読む（フレームの頭で1回だけ）
   2. カーソル移動・決定・戻るを baseMove に渡す
   3. 次のフレームでもう一度 loop を呼ぶ
   ---------------------------------------------------------- */
function loop() {
  GP.poll(); // 1.
  BM.stp(); // 2.
  requestAnimationFrame(loop); // 3.
}

/* ==========================================================
   ■ 起動（必ず最後に書く）
   ========================================================== */
init();
loop();
