/* ==========================================================
   GTap.js  連打（隕石破壊）ゲーム
   ・元は GTap.jsp に直接書いてあった処理を、ほかの画面と同じ形
     （ES Module）に移したもの。ゲームの中身は変えていない
   ・baseMove.js は使わない。カーソルで項目を選ぶ画面ではないので、
     ボタンの読み取りは gamepadAPI から直接見る

   【ルール】ひとりぶんの動きは元のゲームと同じ
     ・Pごとに自分の隕石を持つ。HP・大きさ・破壊数は全部Pごとに独立で、
       ほかの人の隕石には影響しない（1人で遊べば元の動きとまったく同じ）
     ・自分のコントローラの A / B / X / Y で自分の隕石を叩く。1発 HIT ダメージ
     ・HPが0になったら自分の破壊数が1増えて、次の隕石が出る
       （HPは毎回ランダム）
     ・制限時間は全員共通。切れたら破壊数の多い順に順位をつけて
       リザルトへ送る。同じ破壊数ならP番号の小さい方を上にする
     ・Pごとに「連打！！」ボタンも置いてある（コントローラが無いとき用）

   【画面の作り】
     ・人数は人数選択で決めた値（gamepadAPI が覚えている）
     ・Pごとの区画（隕石・HPバー・破壊数・ボタン）は、このファイルが
       読み込み時に人数ぶん作る。JSPには入れ物の div だけ置いてある

   【リザルトへ渡すもの】
     ・rank1〜rankN   … 1位から順のP番号
     ・score1〜scoreN … そのPの破壊数（P番号ごと。順位の順ではない）
     ・name1〜nameN   … そのPの名前（P番号ごと。未ログインは guest）
     ・game           … このゲームの game.id。DBに残すのに要る
     POST で送る（GETのクエリにすると結果がURLに見えてしまうため）。
     受け取るのは ResultCon で、心理戦と同じ入口

   【コントローラが抜けたとき】
     通知を出すだけで、ゲームは止めない（切断で遷移はしない決まり）

   【HTML側の前提】
     #players[data-img][data-game]
                        … Pごとの区画を入れる枠
                          data-img  は隕石の画像のURL（モジュールからは JSP の
                                    contextPath が読めないので属性で受け取る）
                          data-game はこのゲームの game.id（GTapCon が入れる）
     #time              … 残り時間（秒）。全員共通
     #message           … 終了の文
   ========================================================== */
"use strict"; //jsのモード
import * as GP from "./gamepadAPI.js";
import * as NT from "./notice.js";

/* ==========================================================
   ■ 要素の宣言
   ========================================================== */

/* ---- DOM要素宣言 ---- */
const area = document.getElementById("players"); // Pごとの区画を入れる枠
const timeText = document.getElementById("time"); // 残り時間
const message = document.getElementById("message"); // 終了の文

/* ---- 変数・定数宣言 ---- */
const RSURL = "ResultCon"; // リザルトの入口（同じ階層なので相対で足りる）
const GAME = area.dataset.game || ""; // このゲームの game.id（JSPが入れる）

const TIME = 30; // 制限時間（秒）
const HIT = 10; // 1発のダメージ
const HPMX = 150; // 隕石のHPの上限（元のまま。1〜150）

// コントローラを見る間隔（ミリ秒）。これより短い押下は取りこぼす。
// 画面の更新（約16.7msに1回）に合わせると速い連打が消えるので、別にしている。
// 多くのコントローラは毎秒125〜250回しか状態を変えないので、
// これ以上細かくしても意味は薄い
const POLL = 5;

// 攻撃に使うボタン（A / B / X / Y）。どれを押しても1発入る。
// 押した瞬間だけを数えるので、別のボタンを交互に押せばその分だけ速く叩ける
const ATK = [0, 1, 2, 3];

const GROW = 0.02; // 隕石が1回で大きくなる量
const GRWT = 100; // 大きくする間隔（ミリ秒）
const SPIN = 50; // 回転の速さ（小さいほど速い）

const OK = "💥 隕石破壊！"; // 壊したときの文
const OKT = 500; // その文を出しておく時間（ミリ秒）

const END_WAIT = 2500; // 終了の文を読む時間（ミリ秒）。経ったらリザルトへ

let n = 1; // 参加人数
let pls = []; // Pごとの状態と表示（pls[0] が1P）

let left = TIME; // 残り時間（秒）
let playing = true; // 遊んでいる間だけ true
let timer = null; // 残り時間を数えるタイマー
let mover = null; // 隕石を大きくするタイマー

/* ==========================================================
   ■ 初期化
   ========================================================== */

/* ----------------------------------------------------------
   init(): 画面を開いたときの準備
   1. 人数選択で決めた人数を取り出す
   2. Pごとの区画を人数ぶん作る（中で最初の隕石も出す）
   3. 残り時間と、隕石が近づいてくる演出を動かし始める
   4. コントローラが抜けたときに呼ばれる関数を登録する
   ※ 呼び出しはファイルの一番最後（下の「起動」）
   ---------------------------------------------------------- */
function init() {
  n = GP.getTar(); // 1.

  for (let p = 0; p < n; p++) pls.push(mkBox(p)); // 2.

  timer = window.setInterval(tick, 1000); // 3.
  mover = window.setInterval(move, GRWT);

  GP.onCut(cut); // 4.
}

/* ==========================================================
   ■ 画面を組み立てる機能
   ========================================================== */

/* ----------------------------------------------------------
   mkBox(p): Pひとりぶんの区画を作って画面に足し、状態を返す
   ・中身は元のゲームと同じ部品（隕石・HPバー・HPの数字・破壊数・
     連打ボタン・破壊の文）を1セット
   ・名前はログインしていればその名前、していなければ guest
   ---------------------------------------------------------- */
function mkBox(p) {
  const box = div("pbox");

  const who = div("pname");
  who.textContent = `${p + 1}P：${GP.pl(p).name}`;

  // 隕石
  const ga = div("gameArea");
  const met = document.createElement("img");
  met.className = "meteor";
  met.src = area.dataset.img;
  met.alt = "隕石";
  ga.appendChild(met);

  // HPバー
  const hbox = div("hp-box");
  const bar = div("hp-bar");
  hbox.appendChild(bar);

  // HPの数字
  const htxt = div("hp-text");

  // 破壊数
  const cnt = div("pcnt");

  // 連打ボタン（コントローラが無いとき用）
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "atk";
  btn.textContent = "連打！！";

  // 破壊の文
  const msg = div("pmsg");

  box.appendChild(who);
  box.appendChild(ga);
  box.appendChild(hbox);
  box.appendChild(htxt);
  box.appendChild(cnt);
  box.appendChild(btn);
  box.appendChild(msg);
  area.appendChild(box);

  // このPの状態
  const s = {
    maxHp: 0, // 隕石のHPの最大
    hp: 0, // 隕石の今のHP
    scale: 1, // 隕石の大きさ
    score: 0, // 破壊数
    met: met,
    bar: bar,
    htxt: htxt,
    cnt: cnt,
    btn: btn,
    msg: msg,
  };

  btn.addEventListener("click", () => hit(s));

  make(s); // 最初の隕石
  draw(s);

  return s;
}

/* ----------------------------------------------------------
   div(cls): class を付けた div を1つ作る
   ---------------------------------------------------------- */
function div(cls) {
  const d = document.createElement("div");
  d.className = cls;
  return d;
}

/* ==========================================================
   ■ 表示機能
   ========================================================== */

/* ----------------------------------------------------------
   draw(s): そのPの破壊数とHPの表示を今の値にそろえる
   ・色の分け方は元のゲームと同じ（60%超=緑 / 30%超=橙 / それ以下=赤）
   ---------------------------------------------------------- */
function draw(s) {
  const pct = (s.hp / s.maxHp) * 100;

  s.bar.style.width = pct + "%";
  s.htxt.textContent = `隕石HP：${s.hp} / ${s.maxHp}`;
  s.cnt.textContent = `破壊数：${s.score}`;

  if (pct > 60) s.bar.style.backgroundColor = "limegreen";
  else if (pct > 30) s.bar.style.backgroundColor = "orange";
  else s.bar.style.backgroundColor = "red";
}

/* ==========================================================
   ■ 隕石機能
   ========================================================== */

/* ----------------------------------------------------------
   make(s): そのPに新しい隕石を出す（HPはランダム。元のまま 1〜HPMX）
   ---------------------------------------------------------- */
function make(s) {
  s.maxHp = Math.floor(Math.random() * HPMX) + 1;
  s.hp = s.maxHp;
  s.scale = 1;

  s.met.style.transform = "scale(1)";
}

/* ----------------------------------------------------------
   hit(s): そのPが自分の隕石を叩く
   ・HPが0以下になったら破壊数が1増えて、次の隕石が出る
   ---------------------------------------------------------- */
function hit(s) {
  if (!playing) return;

  s.hp -= HIT;

  if (s.hp > 0) {
    draw(s);
    return;
  }

  s.hp = 0;
  draw(s);

  s.score++;
  s.msg.textContent = OK;

  make(s);
  draw(s);

  window.setTimeout(() => {
    if (playing) s.msg.textContent = "";
  }, OKT);
}

/* ----------------------------------------------------------
   move(): 隕石を少しずつ大きく・回す（見た目だけ。全員ぶん）
   ---------------------------------------------------------- */
function move() {
  if (!playing) return;

  const deg = Date.now() / SPIN;

  pls.forEach((s) => {
    s.scale += GROW;
    s.met.style.transform = `scale(${s.scale}) rotate(${deg}deg)`;
  });
}

/* ==========================================================
   ■ 進行機能
   ========================================================== */

/* ----------------------------------------------------------
   tick(): 1秒ごとに残り時間を減らす（全員共通）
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
  window.clearInterval(mover);
  timer = null;
  mover = null;

  timeText.textContent = "0";

  pls.forEach((s) => {
    s.btn.disabled = true;
    s.msg.textContent = "";
  });

  message.textContent = `ゲーム終了！\n${top1()}`;

  window.setTimeout(send, END_WAIT);
}

/* ----------------------------------------------------------
   top1(): 1位の人を文にする（終了の文に出す用）
   ---------------------------------------------------------- */
function top1() {
  const p = rank()[0];
  return `${p + 1}P ${GP.pl(p).name} の勝ち！（${pls[p].score}個）`;
}

/* ----------------------------------------------------------
   rank(): 破壊数の多い順に並べたP番号（0始まり）の配列
   ・同じ破壊数なら、P番号の小さい方を上にする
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
   send(): 順位と破壊数をリザルトへ送る
   ・aタグでは行けないので form を作って POST する
     （GETのクエリにすると、結果がURLに出てしまう）
   ・rank1 が1位のP番号。score と name と col はP番号ごと
   ・name はDBに残すため。サーバは誰がログインしているかを持っていない
     （ログインの結果はブラウザ側にしかない）ので、ここで渡す。
     未ログインなら "guest" が入っている
   ・col は players.color（登録した人は 1〜10）。リザルトのアバター画像を
     選ぶのに使う。名前と同じ理由で、ブラウザ側しか持っていないので送る。
     未ログイン（ゲスト）は 0 で、リザルトは黒のアバターを出す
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
   2. 参加しているPぶん、A / B / X / Y を押した瞬間を見て自分の隕石を叩く
      ・GP.pad(p) は、そのPに割り当てたコントローラが今つながっている
        ときだけ返る。抜けていれば null なので何も起きない
      ・押した瞬間だけを見るので、押しっぱなしでは連打にならない

   ※ ほかの画面のように requestAnimationFrame では回さない。
     rAF は画面の更新に合わせて約16.7msに1回しか来ないので、押してから
     離すまでがそれより短い1発を丸ごと取りこぼす。連打のゲームでは
     速く叩く人ほど損をするので、描画と切り離して細かく見る
   ※ GP.poll() を呼ぶのはこの関数だけにすること。2か所から呼ぶと、
     先に呼んだほうが「押した瞬間」を食べてしまい、逆に減る
   ---------------------------------------------------------- */
function input() {
  GP.poll(); // 1.

  if (!playing) return;

  for (let p = 0; p < n; p++) {
    // 2.
    const g = GP.pad(p);
    if (!g) continue;

    for (const b of ATK) {
      if (GP.dn(g.index, b)) hit(pls[p]);
    }
  }
}

/* ==========================================================
   ■ 起動（必ず最後に書く）
   ========================================================== */
init();
window.setInterval(input, POLL);
