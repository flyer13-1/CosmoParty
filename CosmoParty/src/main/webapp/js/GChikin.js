/* ==========================================================
   GChikin.js  チキンレース（隕石引きつけ）
   ・元は GChikin.jsp に直接書いてあった処理を、ほかのゲーム画面と同じ形
     （ES Module）に移したもの
   ・baseMove.js は使わない。カーソルで項目を選ぶ画面ではないので、
     ボタンの読み取りは gamepadAPI から直接見る

   【ルール】
     ・Pごとに自分の隕石が近づいてくる。近づく速さはPごとにばらばらで、
       ぶつかるまでの時間は毎回ランダム（幅は難易度で決まる。下の LV）
     ・自分のコントローラの A / B / X / Y を押すと振り向き、
       0.2秒後にレーザーを撃つ。撃てた時点までに引きつけた距離が点数
       （結果に出すのは逆向きの「隕石が自分から何メートルの所だったか」）
     ・引きつけるほど高得点。ただし振り向いてから撃つまでの 0.2秒の間に
       隕石が届いてしまうと OUT（0点）
     ・距離の数字は出さない。隕石の大きさを見て自分で判断する
     ・全員の結果が出たらその場で順位をつけてリザルトへ送る。
       同じ点数ならP番号の小さい方を上にする

   【画面の作り】
     ・人数は人数選択で決めた値（gamepadAPI が覚えている）
     ・Pごとの区画（隕石・宇宙飛行士・レーザー）は、このファイルが
       読み込み時に人数ぶん作る。JSPには入れ物の div だけ置いてある
     ・開始は 3・2・1 のカウントダウンのあと自動（START ボタンは無い）

   【リザルトへ渡すもの】GTap.js と同じ
     ・rank1〜rankN   … 1位から順のP番号
     ・score1〜scoreN … そのPの引きつけ距離（P番号ごと。順位の順ではない）。
                        スコア表は大きいほど上位なので、点は引きつけた
                        距離のまま送る
     ・disp1〜dispN   … リザルトに出す文字（"あと 258 m" / "OUT"）。
                        人が見たいのは「隕石がどこまで近づいたか」なので、
                        点とは逆向きの数字を別に送る。DBに残るのは score
     ・name1〜nameN   … そのPの名前（P番号ごと。未ログインは guest）
     ・col1〜colN     … そのPの色（1〜10）。リザルトのアバター画像に使う
     ・game           … このゲームの game.id。DBに残すのに要る
     POST で送る（GETのクエリにすると結果がURLに見えてしまうため）。
     受け取るのは ResultCon で、連打・心理戦と同じ入口

   【コントローラが抜けたとき】
     通知を出すだけで、ゲームは止めない（切断で遷移はしない決まり）

   【HTML側の前提】
     #game[data-image-path][data-game][data-lv]
                        … 画面全体の枠
                          data-image-path は画像フォルダのURL（モジュールからは
                                           JSP の contextPath が読めないので属性で受け取る）
                          data-game       はこのゲームの game.id（GChikinCon が入れる）
                          data-lv         は難易度の名前（easy / normal / hard）。
                                           ゲーム選択で決めた値がセッションに
                                           入っているので、JSPがそれを渡す
     #gameArea          … Pごとの区画を入れる枠
     #startScreen       … 開始前のカウントダウン。#countdown に数字を出す
     #lv                … 難易度の名前（開始前に出すだけ）
     #resultScreen      … 終了の表示。#resultList に全員ぶんを並べる
   ========================================================== */
"use strict"; //jsのモード
import * as GP from "./gamepadAPI.js";
import * as NT from "./notice.js";
// 隕石を撃ち落としたときの音。音のファイル名は sound.js が持っているので、
// ここでは呼び名（SE）だけ知っていればよい。
// ※ sound.js は読み込むとBGMも鳴らし始めるので、この画面のJSPは
//   body に data-bgm="off" を付けて断っている（ゲームの音を邪魔しないため）
import * as SD from "./sound.js";

/* ==========================================================
   ■ 要素の宣言
   ========================================================== */

/* ---- DOM要素宣言 ---- */
const game = document.getElementById("game"); // 画面全体（属性の受け取り用）
const area = document.getElementById("gameArea"); // Pごとの区画を入れる枠
const startScreen = document.getElementById("startScreen"); // 開始前
const countText = document.getElementById("countdown"); // カウントダウンの数字
const lvText = document.getElementById("lv"); // 難易度（出すだけ）
const resultScreen = document.getElementById("resultScreen"); // 終了の表示
const resultList = document.getElementById("resultList"); // 全員ぶんの結果

/* ---- 変数・定数宣言 ---- */
const RSURL = "ResultCon"; // リザルトの入口（同じ階層なので相対で足りる）
const IMG = game.dataset.imagePath || ""; // 画像フォルダのURL（JSPが入れる）
const GAME = game.dataset.game || ""; // このゲームの game.id（JSPが入れる）

// 難易度ごとの設定。ゲーム選択（またはランダム）で選んだ難易度の名前が
// JSPから data-lv で来るので、それで引く
//   min / max … 隕石が届くまでの時間の幅（ミリ秒）。Pごとにこの幅で抽選する
// 速く届くほど、引きつけるか早めに撃つかの判断が難しくなる。
// ※ 振り向いてから撃つまでの時間（COOL）は難易度では変えない。
//   遅くすると「操作が効いていない・不具合」と思われてしまうため
const LV = {
  easy: { min: 12000, max: 16000 },
  normal: { min: 10000, max: 15000 }, // 元のゲームと同じ
  hard: { min: 7000, max: 12000 },
};

const LVD = "normal"; // 難易度が来なかったとき（画面を直接開いた）の既定

// この回の難易度。LV に無い名前が来ても既定に落とすので、画面は必ず動く
const lv = LV[game.dataset.lv] || LV[LVD];

// 振り向いてから発射までの時間（ミリ秒）。この間も隕石は近づくので、
// 長くするほど「待つ」危険が増え、短くするほど操作どおりに撃てる。
// 元は 500 だったが押してからの間が持たないので 200 にしてある。
// 振り向きの見た目（GChikin.css の .character の transition）と同じ長さ
const COOL = 200;

const MAXD = 1000; // 開始時の距離（m）。引きつけ距離の上限でもある

// 隕石を撃ち落としたときの効果音の呼び名（sound.js の SRC）
const SE = "explode";

// コントローラを見る間隔（ミリ秒）。画面の更新（約16.7msに1回）に合わせると、
// それより短い「押してすぐ離す」を丸ごと取りこぼす。狙った瞬間で撃つゲームなので
// 描画とは切り離して細かく見る
const POLL = 5;

// 発射に使うボタン（A / B / X / Y）。どれを押しても撃てる
const ATK = [0, 1, 2, 3];

// キーボードでも撃てるようにするか。本番はコントローラだけなので false。
// 手元で動きを見るときだけ true にする（1P=Space / 2P=F / 3P=J / 4P=Enter）
const KBD = false;
const KEYS = { Space: 0, KeyF: 1, KeyJ: 2, Enter: 3 };

const CNT = 3; // カウントダウンの秒数
const CNTW = 1000; // カウントダウンの1コマの長さ（ミリ秒）

const END_WAIT = 2500; // 終了の表示を読む時間（ミリ秒）。経ったらリザルトへ

let n = 1; // 参加人数
let pls = []; // Pごとの状態と表示（pls[0] が1P）

let playing = false; // 遊んでいる間だけ true
let raf = null; // 画面の更新（requestAnimationFrame）の番号
let poller = null; // コントローラを見るタイマー

/* ==========================================================
   ■ 初期化
   ========================================================== */

/* ----------------------------------------------------------
   init(): 画面を開いたときの準備
   1. 人数選択で決めた人数を取り出す
   2. Pごとの区画を人数ぶん作る
   3. コントローラが抜けたときに呼ばれる関数を登録する
   4. 今の難易度を出す（textContent で入れる。属性から来た文字なので、
      HTMLとして読ませない）
   5. 3・2・1 を出してから始める
   ※ 呼び出しはファイルの一番最後（下の「起動」）
   ---------------------------------------------------------- */
function init() {
  n = GP.getTar(); // 1.

  for (let p = 0; p < n; p++) pls.push(mkBox(p)); // 2.

  GP.onCut(cut); // 3.

  // 知らない名前が来たときは既定で動くので、画面にも既定の名前を出す
  lvText.textContent = LV[game.dataset.lv] ? game.dataset.lv : LVD; // 4.

  count(CNT); // 5.
}

/* ----------------------------------------------------------
   count(left): カウントダウン。0 になったら始める
   ---------------------------------------------------------- */
function count(left) {
  if (left <= 0) {
    countText.textContent = "GO!";

    window.setTimeout(() => {
      startScreen.classList.add("hidden");
      start();
    }, CNTW / 2);

    return;
  }

  countText.textContent = String(left);

  window.setTimeout(() => count(left - 1), CNTW);
}

/* ----------------------------------------------------------
   start(): 全員ぶんの隕石を動かし始める
   ・隕石が届くまでの時間はPごとにランダム（幅は難易度で決まる）
   ---------------------------------------------------------- */
function start() {
  const now = performance.now();

  pls.forEach((s) => {
    s.startTime = now;
    s.limit = lv.min + Math.random() * (lv.max - lv.min);
  });

  playing = true;

  raf = window.requestAnimationFrame(update);
}

/* ==========================================================
   ■ 画面を組み立てる機能
   ========================================================== */

/* ----------------------------------------------------------
   mkBox(p): Pひとりぶんの区画を作って画面に足し、状態を返す
   ・中身は元のゲームと同じ部品（隕石・宇宙飛行士・レーザー）を1セット
   ・名前はログインしていればその名前、していなければ guest
   ---------------------------------------------------------- */
function mkBox(p) {
  const box = document.createElement("div");
  box.className = "player-screen";

  box.innerHTML = `
    <div class="player-info">
      <div class="player-name"></div>
      <div class="player-status">METEOR APPROACHING</div>
    </div>

    <!-- 隕石 -->
    <div class="meteor">
      <div class="meteor-flame"></div>
    </div>

    <!-- 宇宙飛行士 -->
    <div class="character">
      <img src="${IMG}cosmo_astronaut_front_v2.png"
           class="character-front" alt="宇宙飛行士 正面">
      <img src="${IMG}cosmo_astronaut_back_v2.png"
           class="character-back" alt="宇宙飛行士 背面">
      <div class="laser-gun"></div>
    </div>

    <!-- レーザー -->
    <div class="laser-beam"></div>

    <!-- 操作の文 -->
    <div class="cooldown-text">A / B / X / Y で撃つ</div>
  `;

  // 名前は textContent で入れる（DBから来た名前をHTMLとして読ませないため）
  box.querySelector(".player-name").textContent = `${p + 1}P：${
    GP.pl(p).name
  }`;

  area.appendChild(box);

  // このPの状態
  const s = {
    box: box,
    met: box.querySelector(".meteor"),
    chr: box.querySelector(".character"),
    laser: box.querySelector(".laser-beam"),
    stat: box.querySelector(".player-status"),
    cool: box.querySelector(".cooldown-text"),

    startTime: 0, // 隕石が動き出した時刻
    limit: 0, // 隕石が届くまでの時間（ミリ秒）
    rate: 0, // 近づき具合（0〜1）
    state: "playing", // playing / hit / out
    score: 0, // 引きつけた距離（m）
    firing: false, // 振り向いてから撃つまでの間だけ true
  };

  return s;
}

/* ==========================================================
   ■ 進行機能
   ========================================================== */

/* ----------------------------------------------------------
   update(now): 画面の更新ごとに呼ばれる
   1. まだ遊んでいるPの隕石を進める（残りの距離は数字では出さない）
   2. 届いてしまったら OUT
   3. 全員の結果が出たら終わり
   ※ コントローラはここでは見ない（下の input() だけで見る）
   ---------------------------------------------------------- */
function update(now) {
  if (!playing) return;

  pls.forEach((s) => {
    if (s.state !== "playing") return;

    // 1.
    s.rate = Math.min((now - s.startTime) / s.limit, 1);

    draw(s);

    // 2.
    if (s.rate >= 1) out(s);
  });

  // 3.
  if (pls.every((s) => s.state !== "playing")) {
    finish();
    return;
  }

  raf = window.requestAnimationFrame(update);
}

/* ----------------------------------------------------------
   left(s): 隕石までの残りの距離（m）。点数を出すのに使う
            （画面には出さない。数字が見えると目で見て粘る勝負にならない）
   ---------------------------------------------------------- */
function left(s) {
  return Math.max(0, Math.ceil(MAXD * (1 - s.rate)));
}

/* ==========================================================
   ■ 隕石機能
   ========================================================== */

/* ----------------------------------------------------------
   draw(s): 隕石の見た目を今の近づき具合にそろえる（元のゲームと同じ）
   ・近いほど大きく・下に・強く光る
   ---------------------------------------------------------- */
function draw(s) {
  const min = 35; // 遠いときの大きさ（px）
  const max = 240; // ぶつかる直前の大きさ（px）

  const size = min + (max - min) * s.rate;

  s.met.style.width = size + "px";
  s.met.style.height = size + "px";

  s.met.style.top = 35 + s.rate * 13 + "%";

  const glow = 8 + s.rate * 35;

  s.met.style.boxShadow = `0 0 ${glow}px rgba(255, 110, 40, 0.9),
     inset -7px -8px 10px rgba(0, 0, 0, 0.5)`;
}

/* ----------------------------------------------------------
   shoot(s): そのPが撃つ（振り向き → 0.5秒後に発射）
   ・振り向いている間も隕石は近づく。届いてしまえば OUT
   ・一度撃ったら撃ち直しはできない
   ---------------------------------------------------------- */
function shoot(s) {
  if (!playing || s.state !== "playing" || s.firing) return;

  s.firing = true;

  s.chr.classList.add("turning");
  s.cool.textContent = "TURNING...";
  s.stat.textContent = "AIMING...";

  window.setTimeout(() => fire(s), COOL);
}

/* ----------------------------------------------------------
   fire(s): 発射。撃てた時点までに引きつけた距離が点数になる
   ・振り向いている間に隕石が届いていたら、もう OUT なので何もしない
   ---------------------------------------------------------- */
function fire(s) {
  if (s.state !== "playing") return;

  s.state = "hit";
  s.score = MAXD - left(s); // 引きつけた距離

  s.chr.classList.add("firing");
  s.laser.classList.add("active");

  s.cool.textContent = "FIRE!!";
  s.stat.textContent = "DESTROYED!";
  s.stat.classList.add("success");

  SD.play(SE);

  s.met.style.display = "none";

  boom(s);

  window.setTimeout(() => s.laser.classList.remove("active"), 300);
}

/* ----------------------------------------------------------
   boom(s): 撃破のエフェクト（見た目だけ）
   ---------------------------------------------------------- */
function boom(s) {
  const e = document.createElement("div");
  e.className = "explosion";

  s.box.appendChild(e);

  window.setTimeout(() => e.remove(), 600);
}

/* ----------------------------------------------------------
   out(s): 隕石が届いてしまった。そのPは0点
   ---------------------------------------------------------- */
function out(s) {
  if (s.state !== "playing") return;

  s.state = "out";
  s.score = 0;

  s.met.style.display = "none";
  s.chr.style.opacity = "0";

  s.stat.textContent = "OUT!";
  s.stat.classList.add("out");
  s.cool.textContent = "";

  // 衝突のエフェクト（見た目だけ）
  const e = document.createElement("div");
  e.className = "collision-effect";

  s.box.appendChild(e);

  window.setTimeout(() => e.remove(), 700);
}

/* ==========================================================
   ■ 終了機能
   ========================================================== */

/* ----------------------------------------------------------
   finish(): 全員の結果が出た。少し見せてからリザルトへ
   ---------------------------------------------------------- */
function finish() {
  playing = false;

  window.cancelAnimationFrame(raf);
  window.clearInterval(poller);
  raf = null;
  poller = null;

  resultList.innerHTML = "";

  rank().forEach((p, i) => {
    const s = pls[p];

    const item = document.createElement("div");
    item.className = "result-item";

    // 出し方は disp() に任せる。ここで別に組み立てると、この画面と
    // リザルト画面とで数字が食い違う（前はここだけ引きつけ距離だった）
    item.textContent = `${i + 1}位　${p + 1}P：${GP.pl(p).name}　${disp(s)}`;

    resultList.appendChild(item);
  });

  resultScreen.classList.remove("hidden");

  window.setTimeout(send, END_WAIT);
}

/* ----------------------------------------------------------
   rank(): 引きつけ距離の長い順に並べたP番号（0始まり）の配列
   ・同じ距離なら、P番号の小さい方を上にする
   ・OUT は0点なので自然に下へ回る
   ---------------------------------------------------------- */
function rank() {
  const ps = [];
  for (let p = 0; p < n; p++) ps.push(p);

  ps.sort((a, b) => {
    const d = pls[b].score - pls[a].score;
    return d !== 0 ? d : a - b;
  });

  return ps;
}

/* ----------------------------------------------------------
   gap(s): 隕石が自分から何メートルの所で止まったか
   ・点（score）は「1000m からどれだけ引きつけたか」なので、残りは
     その引き算で出る。別に持たせると、片方だけ直したときにずれる
   ・遊んでいる人が見ているのは近づいてくる隕石なので、「742m 引きつけた」
     より「あと 258m だった」の方が、どれくらい際どかったかが分かる
   ---------------------------------------------------------- */
function gap(s) {
  return MAXD - s.score;
}

/* ----------------------------------------------------------
   disp(s): リザルトに出す「見せる用」の文字
   ・出すのは点そのものではなく、隕石までの残り（gap）。
     点は「大きいほど上位」でないとスコア表と合わないが、人が見るのは
     「どこまで近づけたか」なので、数字を入れ替えて出す
   ・隕石が届いた人は「あと 0 m」ではなく OUT と出す（0点の理由が分かる）
   ---------------------------------------------------------- */
function disp(s) {
  return s.state === "out" ? "OUT" : `あと ${gap(s)} m`;
}

/* ----------------------------------------------------------
   send(): 順位と点数をリザルトへ送る（GTap.js と同じ形）
   ・aタグでは行けないので form を作って POST する
     （GETのクエリにすると、結果がURLに出てしまう）
   ・rank1 が1位のP番号。score と name と col はP番号ごと
   ・name と col はDBと画像に使う。サーバは誰がログインしているかを
     持っていない（ログインの結果はブラウザ側にしかない）ので、ここで渡す
   ・disp はリザルトに出す文字（例：あと 258 m / OUT）。DBに入るのは score だけ
   ・game はこのゲームの game.id。これが無いとDBには残らない
   ---------------------------------------------------------- */
function send() {
  const frm = document.createElement("form");
  frm.method = "POST";
  frm.action = RSURL;

  rank().forEach((p, i) => {
    frm.appendChild(hide("rank" + (i + 1), p + 1));
  });

  for (let p = 0; p < n; p++) {
    frm.appendChild(hide("score" + (p + 1), pls[p].score));
    frm.appendChild(hide("disp" + (p + 1), disp(pls[p])));
    frm.appendChild(hide("name" + (p + 1), GP.pl(p).name));
    frm.appendChild(hide("col" + (p + 1), GP.pl(p).col));
  }

  if (GAME !== "") frm.appendChild(hide("game", GAME));

  document.body.appendChild(frm);
  frm.submit();
}

/* ----------------------------------------------------------
   hide(nm, v): 送信用の hidden を1つ作る
   ---------------------------------------------------------- */
function hide(nm, v) {
  const i = document.createElement("input");
  i.type = "hidden";
  i.name = nm;
  i.value = String(v);
  return i;
}

/* ==========================================================
   ■ 切断の受け取り機能（gamepadAPI から呼ばれる）
   ========================================================== */

/* ----------------------------------------------------------
   cut(p): 参加者のコントローラが抜けたとき
   ・知らせるだけで、ゲームは止めない（切断で遷移はしない決まり）
   ---------------------------------------------------------- */
function cut(p) {
  NT.notice(`${p + 1}Pのコントローラが外れました。\nつなぎ直してください。`);
}

/* ==========================================================
   ■ 監視ループ機能
   ========================================================== */

/* ----------------------------------------------------------
   input(): POLL ミリ秒ごとに呼ばれる。コントローラを見るのはここだけ
   1. コントローラを読む
   2. 参加しているPぶん、A / B / X / Y を押した瞬間を見て、そのPが撃つ
      ・GP.pad(p) は、そのPに割り当てたコントローラが今つながっている
        ときだけ返る。抜けていれば null なので何も起きない
      ・自分のコントローラしか自分の隕石には効かない（本番の形）
   ※ GP.poll() を呼ぶのはこの関数だけにすること。2か所から呼ぶと、
     先に呼んだほうが「押した瞬間」を食べてしまう
   ---------------------------------------------------------- */
function input() {
  GP.poll(); // 1.

  if (!playing) return;

  for (let p = 0; p < n; p++) {
    // 2.
    const g = GP.pad(p);
    if (!g) continue;

    for (const b of ATK) {
      if (GP.dn(g.index, b)) shoot(pls[p]);
    }
  }
}

/* ----------------------------------------------------------
   key(e): キーボードで撃つ（KBD が true のときだけ）
   ・本番はコントローラだけなので、ふだんは何もしない
   ---------------------------------------------------------- */
function key(e) {
  if (!KBD || !playing || e.repeat) return;

  const p = KEYS[e.code];
  if (p === undefined || p >= n) return;

  e.preventDefault();
  shoot(pls[p]);
}

/* ==========================================================
   ■ 起動（必ず最後に書く）
   ========================================================== */
init();
poller = window.setInterval(input, POLL);
document.addEventListener("keydown", key);
