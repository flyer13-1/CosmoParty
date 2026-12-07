/* ==========================================================
   GTap.js  連打（隕石破壊）ゲーム
   ・元は GTap.jsp に直接書いてあった1人用の処理を、ほかの画面と同じ形
     （ES Module）に移し、コントローラで複数人が遊べるようにした
   ・baseMove.js は使わない。カーソルで項目を選ぶ画面ではないので、
     ボタンの読み取りは gamepadAPI から直接見る

   【ルール】
     ・人数選択で決めた人数ぶん参加する（gamepadAPI が覚えている）
     ・各Pは自分のコントローラのAボタンで隕石を叩く。1発 HIT ダメージ
     ・HPが0になったら、最後の一撃を入れたPに1点。すぐ次の隕石が出る
       （HPは毎回ランダムなので、固い隕石を押し切った人が得をする）
     ・制限時間が切れたら、破壊数の多い順に順位をつけてリザルトへ送る
       同じ破壊数ならP番号の小さい方を上にする
     ・コントローラが無いとき用に、画面の「連打！！」ボタンも残してある
       （押すと1Pの攻撃になる。動作確認やマウスでの試し用）

   【リザルトへ渡すもの】
     ・rank1〜rankN  … 1位から順のP番号
     ・score1〜scoreN … そのPの破壊数（P番号ごと。順位の順ではない）
     POST で送る（GETのクエリにすると結果がURLに見えてしまうため）。
     受け取るのは ResultCon で、心理戦と同じ入口

   【コントローラが抜けたとき】
     通知を出すだけで、画面は動かさない（切断で遷移はしない決まり）

   【HTML側の前提】
     #score   … 全員の破壊数の合計
     #time    … 残り時間（秒）
     #plist   … Pごとの破壊数を出す枠（中身はこのファイルが作る）
     #meteor  … 隕石の画像
     #hpBar / #hpText … 隕石のHP
     #message … 真ん中に出す文
     #attackButton … マウス用の攻撃ボタン
   ========================================================== */
"use strict"; //jsのモード
import * as GP from "./gamepadAPI.js";
import * as NT from "./notice.js";

/* ==========================================================
   ■ 要素の宣言
   ========================================================== */

/* ---- DOM要素宣言 ---- */
const scoreText = document.getElementById("score"); // 合計の破壊数
const timeText = document.getElementById("time"); // 残り時間
const plist = document.getElementById("plist"); // Pごとの破壊数
const meteor = document.getElementById("meteor"); // 隕石
const hpBar = document.getElementById("hpBar"); // HPの棒
const hpText = document.getElementById("hpText"); // HPの数字
const message = document.getElementById("message"); // 真ん中の文
const atkBtn = document.getElementById("attackButton"); // マウス用のボタン

/* ---- 変数・定数宣言 ---- */
const RSURL = "ResultCon"; // リザルトの入口（同じフォルダ階層なので相対で足りる）

const TIME = 30; // 制限時間（秒）
const HIT = 10; // 1発のダメージ
const HPMN = 30; // 隕石のHPの下限
const HPMX = 150; // 隕石のHPの上限

const ATK = 0; // 攻撃に使うボタン（A）

const GROW = 0.2; // 隕石が1秒で大きくなる量
const SPIN = 50; // 回転の速さ（小さいほど速い）

const END_WAIT = 2500; // 終了の文を読む時間（ミリ秒）。経ったらリザルトへ

const OK = "💥 隕石破壊！"; // 壊したときの文
const OKT = 500; // その文を出しておく時間（ミリ秒）

let n = 1; // 参加人数
let cnt = []; // Pごとの破壊数（cnt[0] が1P）
let rows = []; // Pごとの表示欄（rows[0] が1P）

let maxHp = 0; // 今の隕石のHPの最大
let hp = 0; // 今の隕石のHP
let born = 0; // 今の隕石が出てきた時刻

let left = TIME; // 残り時間（秒）
let playing = true; // 遊んでいる間だけ true
let timer = null; // 残り時間を数えるタイマー

/* ==========================================================
   ■ 初期化
   ========================================================== */

/* ----------------------------------------------------------
   init(): 画面を開いたときの準備
   1. 人数選択で決めた人数を取り出して、Pごとの入れ物を作る
   2. 画面にPごとの欄を並べる
   3. 最初の隕石を出す
   4. 残り時間を数え始める
   5. コントローラが抜けたときに呼ばれる関数を登録する
   ※ 呼び出しはファイルの一番最後（下の「起動」）
   ---------------------------------------------------------- */
function init() {
  n = GP.getTar(); // 1.
  cnt = new Array(n).fill(0);

  draw(); // 2.
  make(); // 3.

  timer = window.setInterval(tick, 1000); // 4.

  GP.onCut(cut); // 5.
}

/* ==========================================================
   ■ 表示機能
   ========================================================== */

/* ----------------------------------------------------------
   draw(): Pごとの欄を作って並べる（人数が決まったときに1回）
   ・名前はログインしていればその名前、していなければ guest
   ---------------------------------------------------------- */
function draw() {
  plist.textContent = "";
  rows = [];

  for (let p = 0; p < n; p++) {
    const box = document.createElement("div");
    box.className = "pbox";

    const who = document.createElement("div");
    who.className = "pname";
    who.textContent = `${p + 1}P ${GP.pl(p).name}`;

    const num = document.createElement("div");
    num.className = "pcnt";
    num.textContent = "0";

    box.appendChild(who);
    box.appendChild(num);
    plist.appendChild(box);

    rows.push(num);
  }
}

/* ----------------------------------------------------------
   show(): 破壊数の表示を今の値にそろえる
   ---------------------------------------------------------- */
function show() {
  let sum = 0;

  for (let p = 0; p < n; p++) {
    rows[p].textContent = String(cnt[p]);
    sum += cnt[p];
  }

  scoreText.textContent = String(sum);
}

/* ----------------------------------------------------------
   hpShow(): 隕石のHPの棒と数字を今の値にそろえる
   ---------------------------------------------------------- */
function hpShow() {
  const pct = (hp / maxHp) * 100;

  hpBar.style.width = pct + "%";
  hpText.textContent = `${hp} / ${maxHp}`;

  if (pct > 60) hpBar.style.backgroundColor = "limegreen";
  else if (pct > 30) hpBar.style.backgroundColor = "orange";
  else hpBar.style.backgroundColor = "red";
}

/* ==========================================================
   ■ 隕石機能
   ========================================================== */

/* ----------------------------------------------------------
   make(): 新しい隕石を出す（HPはランダム）
   ---------------------------------------------------------- */
function make() {
  maxHp = Math.floor(Math.random() * (HPMX - HPMN + 1)) + HPMN;
  hp = maxHp;
  born = performance.now();

  meteor.style.transform = "scale(1)";
  hpShow();
}

/* ----------------------------------------------------------
   hit(p): Pが隕石を叩く
   ・HPが0以下になったら、その一撃を入れたPに1点入れて次の隕石を出す
   ---------------------------------------------------------- */
function hit(p) {
  if (!playing) return;

  hp -= HIT;

  if (hp > 0) {
    hpShow();
    return;
  }

  hp = 0;
  hpShow();

  cnt[p]++;
  show();

  message.textContent = `${p + 1}P ${OK}`;
  window.setTimeout(() => {
    if (playing) message.textContent = "";
  }, OKT);

  make();
}

/* ----------------------------------------------------------
   move(): 隕石を少しずつ大きく・回す（見た目だけ）
   ・出てきてからの時間で決めるので、フレームの間隔に左右されない
   ---------------------------------------------------------- */
function move() {
  const sec = (performance.now() - born) / 1000;
  const sc = 1 + sec * GROW;

  meteor.style.transform = `scale(${sc}) rotate(${Date.now() / SPIN}deg)`;
}

/* ==========================================================
   ■ 進行機能
   ========================================================== */

/* ----------------------------------------------------------
   tick(): 1秒ごとに残り時間を減らす
   ---------------------------------------------------------- */
function tick() {
  left--;
  timeText.textContent = String(left);

  if (left <= 0) over();
}

/* ----------------------------------------------------------
   over(): 時間切れ。遊べなくしてから、少し待ってリザルトへ
   ---------------------------------------------------------- */
function over() {
  playing = false;

  window.clearInterval(timer);
  timer = null;

  atkBtn.disabled = true;
  timeText.textContent = "0";

  message.textContent = `ゲーム終了！\n${top1()}`;

  window.setTimeout(send, END_WAIT);
}

/* ----------------------------------------------------------
   top1(): 1位の人を文にする（終了の文に出す用）
   ---------------------------------------------------------- */
function top1() {
  const r = rank();
  const p = r[0];

  return `${p + 1}P ${GP.pl(p).name} の勝ち！（${cnt[p]}個）`;
}

/* ----------------------------------------------------------
   rank(): 破壊数の多い順に並べたP番号（0始まり）の配列
   ・同じ破壊数なら、P番号の小さい方を上にする
   ---------------------------------------------------------- */
function rank() {
  const ps = [];
  for (let p = 0; p < n; p++) ps.push(p);

  ps.sort((a, b) => (cnt[b] - cnt[a] !== 0 ? cnt[b] - cnt[a] : a - b));
  return ps;
}

/* ----------------------------------------------------------
   send(): 順位と破壊数をリザルトへ送る
   ・aタグでは行けないので form を作って POST する
     （GETのクエリにすると、結果がURLに出てしまう）
   ・rank1 が1位のP番号。score は P番号ごとの破壊数
   ---------------------------------------------------------- */
function send() {
  const frm = document.createElement("form");
  frm.method = "POST";
  frm.action = RSURL;

  rank().forEach((p, i) => {
    frm.appendChild(hide("rank" + (i + 1), p + 1));
  });

  for (let p = 0; p < n; p++) {
    frm.appendChild(hide("score" + (p + 1), cnt[p]));
  }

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
   ・抜けた時点で gamepadAPI が枠を繰り上げているので、残り時間は
     そのまま遊んでもらう（点はそのPの欄に残る）
   ---------------------------------------------------------- */
function cut(p) {
  NT.notice(`${p + 1}Pのコントローラが外れました。\nつなぎ直してください。`);
}

/* ==========================================================
   ■ 切り替え機能
   ========================================================== */

/* ---- イベントリスナ ---- */
// マウス用のボタン。1Pの攻撃として扱う（コントローラが無いとき用）
atkBtn.addEventListener("click", () => hit(0));

/* ==========================================================
   ■ 監視ループ機能
   ========================================================== */

/* ----------------------------------------------------------
   loop(): 毎フレーム呼ばれる
   1. コントローラを読む（フレームの頭で1回だけ）
   2. 参加しているPぶん、Aボタンを押した瞬間を見て攻撃にする
      ・GP.pad(p) は、そのPに割り当てたコントローラが今つながっている
        ときだけ返る。抜けていれば null なので何も起きない
      ・押した瞬間だけを見るので、押しっぱなしでは連打にならない
   3. 隕石の見た目を進める
   4. 次のフレームでもう一度 loop を呼ぶ
   ---------------------------------------------------------- */
function loop() {
  GP.poll(); // 1.

  if (playing) {
    for (let p = 0; p < n; p++) {
      // 2.
      const g = GP.pad(p);
      if (g && GP.dn(g.index, ATK)) hit(p);
    }

    move(); // 3.
  }

  requestAnimationFrame(loop); // 4.
}

/* ==========================================================
   ■ 起動（必ず最後に書く）
   ========================================================== */
init();
show();
loop();
