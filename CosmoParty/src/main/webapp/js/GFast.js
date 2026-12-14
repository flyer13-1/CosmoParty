/* ==========================================================
   GFast.js  早打ち勝負（元の名前は「見切り」）
   ・元は task-kogawa で作られたものを、ほかのゲーム画面と同じ形
     （ES Module・人数選択・リザルトへPOST）に合わせたもの
   ・baseMove.js は使わない。カーソルで項目を選ぶ画面ではないので、
     コントローラは gamepadAPI から直接見る

   【ルール】
     ・1〜3秒のばらばらな間をおいて、帯の中を物体が左右どちらかから横切る
     ・物体は「隕石（本物）」が6割、「宇宙飛行士・ガスタンク（偽物）」が4割。
       まず本物か偽物かを決めて、偽物ならその中から1つ選ぶ
     ・隕石が出たら、自分のコントローラの A / B / X / Y で撃つ。
       出てから押すまでの時間（ミリ秒）がそのまま自分の合計に足される
     ・しくじり方は3通りあり、それぞれ文と枠の色を分けてある
         お手つき   … 偽物を撃った（＋1秒）
         フライング … 何も出ていないのに撃った（＋1秒）
         撃ち逃し   … 隕石に反応できなかった（見えていた時間ぶん）
     ・隕石が3回出たら終わり。合計時間がいちばん短い人の勝ち
     ・同じ物体に2回は反応できない（1回押したらその物体では終わり）

   【画面の作り】
     ・人数は人数選択で決めた値（gamepadAPI が覚えている）
     ・Pごとの枠は、このファイルが読み込み時に人数ぶん作る。
       JSPには入れ物の div（#players）だけ置いてある
     ・絵は登録の色のアバター。対応表は gamepadAPI が持っている

   【リザルトへ渡すもの】ほかのゲームと同じ
     ・rank1〜rankN   … 1位から順のP番号
     ・score1〜scoreN … そのPの点（P番号ごと。順位の順ではない）
                        このゲームは「速いほど良い」ので、合計時間そのままでは
                        スコア表（大きいほど上位）と逆になる。持ち点 BASE から
                        合計時間を引いた値を点にしている（0より下は0）
     ・disp1〜dispN   … リザルトに出す文字（"1.919 秒"）。点の数字のままでは
                        人に分からないので、画面にはこちらを出してもらう。
                        DBに残るのは score の方
     ・name1〜nameN   … そのPの名前（P番号ごと。未ログインは guest）
     ・col1〜colN     … そのPの色（1〜10）。リザルトのアバター画像に使う
     ・game           … このゲームの game.id。DBに残すのに要る
     POST で送る（GETのクエリにすると結果がURLに見えてしまうため）。
     受け取るのは ResultCon で、ほかのゲームと同じ入口

   【コントローラが抜けたとき】
     通知を出すだけで、ゲームは止めない（切断で遷移はしない決まり）

   【HTML側の前提】
     #game[data-image-path][data-game][data-lv]
                        … 画面全体の枠
                          data-image-path は画像フォルダのURL（モジュールからは
                                          JSP の contextPath が読めないので属性で受け取る）
                          data-game       はこのゲームの game.id（GFastCon が入れる）
                          data-lv         は難易度の名前（easy / normal / hard）
     #lane / #obj       … 物体が横切る帯と、その物体
     #players           … Pごとの枠を入れる枠
     #message           … 今の状況の文
     #result            … 合計時間の一覧
     #startScreen       … 開始前のカウントダウン。#countdown に数字を出す
     #endScreen         … 終了の表示。#endList に全員ぶんを並べる
     #lv                … 難易度の名前（開始前に出すだけ）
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
const lane = document.getElementById("lane"); // 物体が横切る帯
const obj = document.getElementById("obj"); // 横切る物体
const area = document.getElementById("players"); // Pごとの枠を入れる枠
const message = document.getElementById("message"); // 今の状況
const result = document.getElementById("result"); // 合計時間の一覧
const startScreen = document.getElementById("startScreen"); // 開始前
const countText = document.getElementById("countdown"); // カウントダウンの数字
const lvText = document.getElementById("lv"); // 難易度（出すだけ）
const endScreen = document.getElementById("endScreen"); // 終了の表示
const endList = document.getElementById("endList"); // 全員ぶんの結果

/* ---- 変数・定数宣言 ---- */
const RSURL = "ResultCon"; // リザルトの入口（同じ階層なので相対で足りる）
const IMG = game.dataset.imagePath || ""; // 画像フォルダのURL（JSPが入れる）
const GAME = game.dataset.game || ""; // このゲームの game.id（JSPが入れる）

// 横切る物体の絵
// ・本物＝隕石。撃つと反応時間が足される（速いほど良い）
// ・偽物＝味方と物資。撃ったらフライング
const REALS = ["meteoriteS.png", "meteoriteM.png", "meteoriteL.png"];
const FAKES = ["cosmo_astronaut_front_v2.png", "gasTank.png"];

// Pごとのキャラの絵。ふだんは IDLE、隕石に当てたら ATKI に差し替える
const IDLE = "sozai.png";
const ATKI = "sozai2.png";

// 本物（隕石）が出る割合。残りの 4割が偽物で、その中から1つ選ぶ（FAKES）
const REAL = 0.6;
const NEED = 3; // 本物が何回出たら終わりか

const WMIN = 1000; // 次の物体が出るまでの最短（ミリ秒）
const WRND = 2000; // そこに足すばらつき（ミリ秒）
const NEXT = 1500; // 1回終わってから次を待つ時間（ミリ秒）

const PEN = 1000; // フライングの罰（ミリ秒）

// 隕石を撃ち落としたときの効果音の呼び名（sound.js の SRC）。
// 鳴らすのは壊れた1回だけ。当てた人ごとに鳴らすと人数ぶん重なる
const SE = "explode";

// 点に直すときの持ち点（ミリ秒）。合計時間が短いほど点が高くなる。
// 使い切った（10秒より遅い）人は0点。本物3回ぶんなので、ふつうに遊べば
// 合計は2〜3秒くらいにおさまる
const BASE = 10000;

// 難易度ごとの設定。
//   spd … 物体が横切る速さ（1秒あたりのpx）。速いほど見てから押す余裕が無い
const LV = {
  easy: { spd: 660 },
  normal: { spd: 900 }, // 元のゲームと同じ速さ（15px × 60コマ）
  hard: { spd: 1200 },
};

const LVD = "normal"; // 難易度が来なかったとき（画面を直接開いた）の既定

// この回の難易度。LV に無い名前が来ても既定に落とすので、画面は必ず動く
const lv = LV[game.dataset.lv] || LV[LVD];

// コントローラを見る間隔（ミリ秒）。反応の速さを計るゲームなので、
// 画面の更新（約16.7msに1回）より細かく見る
const POLL = 5;

// 撃つのに使うボタン（A / B / X / Y）。どれでも撃てる
const ATK = [0, 1, 2, 3];

// キーボードでも撃てるようにするか。本番はコントローラだけなので false。
// 手元で動きを見るときだけ true にする（1P=A / 2P=S / 3P=D / 4P=F）
const KBD = false;
const KEYS = { a: 0, s: 1, d: 2, f: 3 };

const CNT = 3; // カウントダウンの秒数
const CNTW = 1000; // カウントダウンの1コマの長さ（ミリ秒）

const END_WAIT = 2500; // 結果を読む時間（ミリ秒）。経ったらリザルトへ

let n = 1; // 参加人数
let pls = []; // Pごとの状態と表示（pls[0] が1P）

let playing = false; // 遊んでいる間だけ true
let real = false; // 今出ている物体が本物か
let live = false; // 物体が今出ているか
let done = false; // この回の決着がついたか（撃ち切った）
let cnt = 0; // 本物が出た回数

let t0 = 0; // 物体が出た時刻
let last = 0; // 前のコマの時刻（動く量を時間で決めるため）
let x = 0; // 物体の今の位置（px）
let spd = 0; // 今の物体の速さ（px/秒。右向きが＋）

let raf = null; // 物体を動かすループの番号
let wait = null; // 次の物体を待つタイマー
let poller = null; // コントローラを見るタイマー

/* ==========================================================
   ■ 初期化
   ========================================================== */

/* ----------------------------------------------------------
   init(): 画面を開いたときの準備
   1. 人数選択で決めた人数を取り出す
   2. Pごとの枠を人数ぶん作る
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

  show();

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
   start(): 1回目を始める
   ---------------------------------------------------------- */
function start() {
  playing = true;

  message.textContent = "構えて…";

  round();
}

/* ----------------------------------------------------------
   mkBox(p): Pひとりぶんの枠を作って画面に足し、状態を返す
   ・絵は元のゲームと同じキャラ（当てたら構えの絵に変わる）
   ・名前はログインしていればその名前、していなければ guest
   ---------------------------------------------------------- */
function mkBox(p) {
  const box = document.createElement("div");
  box.className = "player";

  const img = document.createElement("img");
  img.className = "char";
  img.src = IMG + IDLE;
  img.alt = ""; // 誰かは下の名前で分かるので、絵には読み上げを付けない

  // 名前は textContent で入れる（DBから来た名前をHTMLとして読ませないため）
  const who = document.createElement("div");
  who.className = "pname";
  who.textContent = `${p + 1}P：${GP.pl(p).name}`;

  const tm = document.createElement("div");
  tm.className = "ptime";

  box.appendChild(img);
  box.appendChild(who);
  box.appendChild(tm);
  area.appendChild(box);

  return {
    box: box,
    img: img,
    tm: tm,
    total: 0, // 合計時間（ミリ秒）。少ないほど良い
    lock: false, // この物体にはもう反応した
    hit: false, // この物体に当てた（本物のとき）
  };
}

/* ==========================================================
   ■ 表示機能
   ========================================================== */

/* ----------------------------------------------------------
   show(): 全員の合計時間を出し直す
   ---------------------------------------------------------- */
function show() {
  pls.forEach((s) => {
    s.tm.textContent = `${(s.total / 1000).toFixed(3)} 秒`;
  });

  result.textContent = `隕石 ${cnt} / ${NEED} 回目`;
}

/* ----------------------------------------------------------
   clear(): Pごとの枠の印（当たり・お手つき・撃ち逃し）と絵を元に戻す
   ---------------------------------------------------------- */
function clear() {
  pls.forEach((s) => {
    s.box.classList.remove("win", "foul", "miss");
    s.img.src = IMG + IDLE;
    s.lock = false;
    s.hit = false;
  });
}

/* ==========================================================
   ■ 進行機能
   ========================================================== */

/* ----------------------------------------------------------
   round(): 次の物体が出るまで待つ
   ---------------------------------------------------------- */
function round() {
  if (!playing) return;

  clear();

  obj.style.display = "none";
  obj.classList.remove("boom");

  window.clearTimeout(wait);
  wait = window.setTimeout(spawn, WMIN + Math.random() * WRND);
}

/* ----------------------------------------------------------
   spawn(): 物体を1つ出して、横へ動かし始める
   ・本物か偽物かはここで決める（本物は REAL の割合）
   ・左右どちらから来るかもここで決める
   ---------------------------------------------------------- */
function spawn() {
  if (!playing || live) return;

  live = true;
  done = false;

  // 何も出ていないのに撃った人（フライング）も、ここで反応できるように戻す。
  // 罰はもう足してあるので、二重には取らない
  pls.forEach((s) => (s.lock = false));

  real = Math.random() < REAL;

  obj.src = IMG + (real ? pick(REALS) : pick(FAKES));

  // いったん画面の外に置いてから出す（置く前に出すと左端に一瞬映る）
  obj.style.left = "-9999px";
  obj.style.display = "block";

  // 絵の大きさは画面の高さで変わるので、出してから測る。
  // 外に出す距離は「絵の幅ぶん」。これより短いと帯の中に半分見えたまま始まり、
  // 長いと出てくるまで待たされる
  const w = obj.offsetWidth || 90;

  const fromLeft = Math.random() < 0.5;

  x = fromLeft ? -w : lane.clientWidth + w;
  spd = fromLeft ? lv.spd : -lv.spd;

  obj.style.left = x + "px";

  t0 = performance.now();
  last = t0;

  message.textContent = "";

  raf = window.requestAnimationFrame(move);
}

/* ----------------------------------------------------------
   pick(list): 配列から1つ選ぶ
   ---------------------------------------------------------- */
function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

/* ----------------------------------------------------------
   move(now): 物体を横へ動かす。外へ出たらその回は終わり
   ・本物を逃がしたときは、押さなかった人に「見えていた時間」を足す
   ・速さは1秒あたりで決めているので、画面の更新が速い機械でも同じ速さになる
   ---------------------------------------------------------- */
function move(now) {
  if (!live || done) return;

  // タブが隠れていたなどで間が空いたときに飛ばないよう上限をつける
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;

  x += spd * dt;

  obj.style.left = x + "px";

  const w = obj.offsetWidth;

  // 進んでいる側の端だけを見る。両方を見ると、出てくる前の位置
  // （反対側の外）がもう「外へ出た」と判定されて、一度も見えないまま消える
  const gone = spd > 0 ? x > lane.clientWidth : x < -w;

  if (gone) {
    live = false;
    obj.style.display = "none";

    if (real) {
      const seen = Math.floor(now - t0);

      // 押さなかった人は、見えていた時間ぶんを損する。
      // 枠は "miss"（お手つきの "foul" とは別の色）
      // ※ お手つきで lock が立っている人も hit は false なので、ここに入る。
      //   偽物を撃ってから隕石を逃した、という二重のしくじりは起こらない
      //   （物体が変わるたびに clear / spawn で lock を戻しているため）
      const late = [];

      pls.forEach((s, p) => {
        if (s.hit) return;

        s.total += seen;
        s.box.classList.add("miss");
        late.push(`${p + 1}P`);
      });

      // 誰が逃したのかを出す。全員ぶん1行にまとめると、当てた人まで
      // 「撃ち逃した」と言われているように見えるため
      message.textContent = `隕石を撃ち逃した！　${late.join(" ")}`;
      show();
    }

    over();
    return;
  }

  raf = window.requestAnimationFrame(move);
}

/* ----------------------------------------------------------
   shoot(p): そのPが撃つ
   ・何も出ていない／偽物 … フライングで PEN ミリ秒の罰
   ・本物 … 出てから押すまでの時間を自分の合計に足す
   ・全員が本物に当てたら、その場でその回を終える
   ---------------------------------------------------------- */
function shoot(p) {
  const s = pls[p];

  if (!playing || done || s.lock) return;

  s.lock = true;

  // 何も出ていない / 偽物を撃った。
  // 罰はどちらも同じだが、何をやったのか分かるように文を分ける。
  // 枠は "foul"（撃ち逃しの "miss" とは別の色）
  if (!live || !real) {
    s.total += PEN;
    s.box.classList.add("foul");

    message.textContent = live
      ? `${p + 1}P お手つき！　隕石じゃない（＋1秒）`
      : `${p + 1}P フライング！　まだ出ていない（＋1秒）`;

    show();
    return;
  }

  // 本物に当てた
  s.hit = true;
  s.total += Math.floor(performance.now() - t0);

  s.img.src = IMG + ATKI; // 構えの絵に差し替える
  s.box.classList.add("win");

  show();

  if (!pls.every((o) => o.hit)) return;

  // 全員が当てた。その場で終える
  done = true;

  window.cancelAnimationFrame(raf);

  obj.classList.add("boom");
  message.textContent = "隕石破壊！";

  SD.play(SE);

  window.setTimeout(() => {
    obj.classList.remove("boom");
    obj.style.display = "none";
    live = false;

    over();
  }, 300);
}

/* ----------------------------------------------------------
   over(): 1回ぶんの終わり。本物だったら回数を数えて、3回で終了
   ---------------------------------------------------------- */
function over() {
  if (real) {
    cnt++;
    show();

    if (cnt >= NEED) {
      finish();
      return;
    }
  }

  window.clearTimeout(wait);
  wait = window.setTimeout(round, NEXT);
}

/* ----------------------------------------------------------
   finish(): 終わり。順位を出してから、少し待ってリザルトへ
   ---------------------------------------------------------- */
function finish() {
  playing = false;
  live = false;

  window.clearTimeout(wait);
  window.cancelAnimationFrame(raf);
  window.clearInterval(poller);

  obj.style.display = "none";

  endList.innerHTML = "";

  rank().forEach((p, i) => {
    const row = document.createElement("div");
    row.className = "end-item";

    row.textContent = `${i + 1}位　${p + 1}P：${GP.pl(p).name}　${(
      pls[p].total / 1000
    ).toFixed(3)} 秒`;

    endList.appendChild(row);
  });

  const w = rank()[0];
  message.textContent = `${w + 1}P ${GP.pl(w).name} の勝ち！`;

  endScreen.classList.remove("hidden");

  window.setTimeout(send, END_WAIT);
}

/* ----------------------------------------------------------
   rank(): 合計時間の短い順に並べたP番号（0始まり）の配列
   ・同じ時間なら、P番号の小さい方を上にする
   ---------------------------------------------------------- */
function rank() {
  const ps = [];
  for (let p = 0; p < n; p++) ps.push(p);

  ps.sort((a, b) => {
    const d = pls[a].total - pls[b].total;
    return d !== 0 ? d : a - b;
  });

  return ps;
}

/* ----------------------------------------------------------
   point(s): そのPの点。合計時間が短いほど高い
   ・スコア表は点が大きいほど上位なので、時間のままでは逆になる。
     持ち点 BASE から合計時間を引いて点にする（0より下は0）
   ---------------------------------------------------------- */
function point(s) {
  return Math.max(0, BASE - s.total);
}

/* ----------------------------------------------------------
   secs(s): そのPの合計時間を「1.919 秒」の形にする
   ・点（持ち点−合計時間）の数字は人には分かりにくいので、リザルトには
     これを disp として送って、点の代わりに出してもらう
   ---------------------------------------------------------- */
function secs(s) {
  return `${(s.total / 1000).toFixed(3)} 秒`;
}

/* ----------------------------------------------------------
   send(): 順位と点をリザルトへ送る（ほかのゲームと同じ形）
   ・aタグでは行けないので form を作って POST する
     （GETのクエリにすると、結果がURLに出てしまう）
   ・rank1 が1位のP番号。score と name と col はP番号ごと
   ・name と col はDBと画像に使う。サーバは誰がログインしているかを
     持っていない（ログインの結果はブラウザ側にしかない）ので、ここで渡す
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
    frm.appendChild(hide("score" + (p + 1), point(pls[p])));
    frm.appendChild(hide("disp" + (p + 1), secs(pls[p])));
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
   2. 参加しているPぶん、A / B / X / Y を押した瞬間を見て撃つ
      ・GP.pad(p) は、そのPに割り当てたコントローラが今つながっている
        ときだけ返る。抜けていれば null なので何も起きない
      ・自分のコントローラしか自分の判定には効かない（本番の形）
   ※ GP.poll() を呼ぶのはこの関数だけにすること
   ---------------------------------------------------------- */
function input() {
  GP.poll(); // 1.

  if (!playing) return;

  for (let p = 0; p < n; p++) {
    // 2.
    const g = GP.pad(p);
    if (!g) continue;

    for (const b of ATK) {
      if (GP.dn(g.index, b)) {
        shoot(p);
        break; // 同じコマで2つ押しても1回ぶん
      }
    }
  }
}

/* ----------------------------------------------------------
   key(e): キーボードで撃つ（KBD が true のときだけ）
   ・本番はコントローラだけなので、ふだんは何もしない
   ---------------------------------------------------------- */
function key(e) {
  if (!KBD || !playing || e.repeat) return;

  const p = KEYS[e.key.toLowerCase()];
  if (p === undefined || p >= n) return;

  e.preventDefault();
  shoot(p);
}

/* ==========================================================
   ■ 起動（必ず最後に書く）
   ========================================================== */
init();
poller = window.setInterval(input, POLL);
document.addEventListener("keydown", key);
