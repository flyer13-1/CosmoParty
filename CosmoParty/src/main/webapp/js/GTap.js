/* ==========================================================
   GTap.js  連打（隕石破壊）ゲーム
   ・元は GTap.jsp に直接書いてあった処理を、ほかの画面と同じ形
     （ES Module）に移したもの。ゲームの中身は変えていない
   ・baseMove.js は使わない。カーソルで項目を選ぶ画面ではないので、
     ボタンの読み取りは gamepadAPI から直接見る

   【ルール】ひとりぶんの動きは元のゲームと同じ
     ・Pごとに自分の隕石を持つ。HP・大きさ・破壊数は全部Pごとに独立で、
       ほかの人の隕石には影響しない（1人で遊べば元の動きとまったく同じ）
     ・自分のコントローラの A / B / X / Y で自分の隕石を叩く
     ・HPが0になったら自分の破壊数が1増えて、次の隕石が出る（HPは毎回ランダム）
     ・隕石は大中小の3種類。固いほど大きい絵になる
       （小=HP 1〜50 / 中=51〜100 / 大=101〜150）
       大きさは硬さの目印で、1発のダメージはどの隕石でも同じ
     ・難易度（easy / normal / hard）で「1発のダメージ」と「大中小の出やすさ」が
       変わる。制限時間は3つとも同じ（下の LV に表がある）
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
     #players[data-image-path][data-game][data-lv]
                        … Pごとの区画を入れる枠
                          data-image-path は画像フォルダのURL（モジュールからは
                                          JSP の contextPath が読めないので属性で
                                          受け取る）。隕石の絵の名前は MET にある
                          data-game       はこのゲームの game.id（GTapCon が入れる）
                          data-lv         は難易度の名前（easy / normal / hard）。
                                          ゲーム選択で決めた値がセッションに
                                          入っているので、JSPがそれを渡す
     #time              … 残り時間（秒）。全員共通
     #lv                … 難易度の名前（画面に出すだけ）
     #message           … 終了の文
   ========================================================== */
"use strict"; //jsのモード
import * as GP from "./gamepadAPI.js";
import * as NT from "./notice.js";
// 隕石を壊したときの爆発音。音のファイル名は sound.js が持っているので、
// ここでは呼び名（SE）だけ知っていればよい。
// ※ sound.js は読み込むとBGMも鳴らし始めるので、この画面のJSPは
//   body に data-bgm="off" を付けて断っている（ゲームの音を邪魔しないため）
import * as SD from "./sound.js";

/* ==========================================================
   ■ 要素の宣言
   ========================================================== */

/* ---- DOM要素宣言 ---- */
const area = document.getElementById("players"); // Pごとの区画を入れる枠
const timeText = document.getElementById("time"); // 残り時間
const lvText = document.getElementById("lv"); // 難易度（出すだけ）
const message = document.getElementById("message"); // 終了の文

/* ---- 変数・定数宣言 ---- */
const RSURL = "ResultCon"; // リザルトの入口（同じ階層なので相対で足りる）
const IMG = area.dataset.imagePath || ""; // 画像フォルダのURL（JSPが入れる）
const GAME = area.dataset.game || ""; // このゲームの game.id（JSPが入れる）

const TIME = 30; // 制限時間（秒）。難易度では変えない（破壊数の意味を揃えるため）

// 隕石のHPの幅。1種類ぶんが STEP で、種類は下の MET の数だけある。
// 小=1〜50 / 中=51〜100 / 大=101〜150 で、上限は元のゲームと同じ150。
// 絵が3種類しかないので、種類を増やすなら絵も足すこと
const STEP = 50;

// 種類ごとの画像・名前・大きさの基準。添字は 0=小 / 1=中 / 2=大
const MET = ["meteoriteS.png", "meteoriteM.png", "meteoriteL.png"];
const MNM = ["小", "中", "大"];
const MSC = [0.75, 1, 1.3];

// 難易度ごとの設定。ゲーム選択（またはランダム）で選んだ難易度の名前が
// JSPから data-lv で来るので、それで引く
//   hit … 1発のダメージ。小さいほど連打が要る
//   w   … 小 / 中 / 大 の出やすさ（合計で割って使うので比でよい）
// 1個壊すのに要る平均の連打数は easy 約5.9 / normal 約8.0 / hard 約11.2 回。
// 制限時間は3つとも同じなので、効くのは「1個の硬さ」だけ
const LV = {
  easy: { hit: 14, w: [1, 1, 1] }, // 小中大が 1/3 ずつ
  normal: { hit: 10, w: [1, 1, 1] }, // 元のゲームと同じ
  hard: { hit: 8, w: [1, 2, 2] }, // 小20% / 中40% / 大40%
};

const LVD = "normal"; // 難易度が来なかったとき（画面を直接開いた）の既定

// この回の難易度。LV に無い名前が来ても既定に落とすので、画面は必ず動く
const lv = LV[area.dataset.lv] || LV[LVD];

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
const SE = "explode"; // 壊したときの効果音の呼び名（sound.js の SRC）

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
   5. 今の難易度を出す（textContent で入れる。属性から来た文字なので、
      HTMLとして読ませない）
   ※ 呼び出しはファイルの一番最後（下の「起動」）
   ---------------------------------------------------------- */
function init() {
  n = GP.getTar(); // 1.

  // 知らない名前が来たときは既定で動くので、画面にも既定の名前を出す
  lvText.textContent = LV[area.dataset.lv] ? area.dataset.lv : LVD; // 5.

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

  // 隕石（絵と大きさは make() が HP に合わせて入れる）
  const ga = div("gameArea");
  const met = document.createElement("img");
  met.className = "meteor";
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
    kind: 0, // 隕石の種類（0=小 / 1=中 / 2=大）
    base: 1, // 種類で決まる大きさの基準
    scale: 1, // 隕石の大きさ（基準の何倍まで膨らんだか）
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
  s.htxt.textContent = `${MNM[s.kind]}隕石　HP：${s.hp} / ${s.maxHp}`;
  s.cnt.textContent = `破壊数：${s.score}`;

  if (pct > 60) s.bar.style.backgroundColor = "limegreen";
  else if (pct > 30) s.bar.style.backgroundColor = "orange";
  else s.bar.style.backgroundColor = "red";
}

/* ==========================================================
   ■ 隕石機能
   ========================================================== */

/* ----------------------------------------------------------
   make(s): そのPに新しい隕石を出す
   ・まず大中小を抽選して（難易度ごとの出やすさ）、その幅の中でHPを決める
     小=1〜50 / 中=51〜100 / 大=101〜150
   ・固い隕石ほど大きい絵になる
   ・出やすさが 1:1:1 のときは「HPを1〜150で一様に引く」のと同じ
     （元のゲームと同じ出方）
   ---------------------------------------------------------- */
function make(s) {
  s.kind = roll();
  s.maxHp = s.kind * STEP + Math.floor(Math.random() * STEP) + 1;
  s.hp = s.maxHp;

  s.base = MSC[s.kind];
  s.scale = 1;

  s.met.src = IMG + MET[s.kind];
  s.met.alt = `${MNM[s.kind]}の隕石`;
  s.met.style.transform = `scale(${s.base})`;
}

/* ----------------------------------------------------------
   roll(): 隕石の種類を抽選する（0=小 / 1=中 / 2=大）
   ・難易度ごとの出やすさ（lv.w）の比で選ぶ
   ---------------------------------------------------------- */
function roll() {
  const all = lv.w.reduce((a, b) => a + b, 0);

  let r = Math.random() * all;

  for (let i = 0; i < lv.w.length; i++) {
    r -= lv.w[i];
    if (r < 0) return i;
  }

  return lv.w.length - 1; // 丸め誤差で漏れたとき用
}

/* ----------------------------------------------------------
   hit(s): そのPが自分の隕石を叩く
   ・1発のダメージは難易度で決まる（lv.hit）
   ・HPが0以下になったら破壊数が1増えて、次の隕石が出る
   ・壊したときだけ爆発音を鳴らす。叩くたびに鳴らすと、連打なので
     音が溜まって潰れる（sound.js 側も8個までで打ち切る）
   ---------------------------------------------------------- */
function hit(s) {
  if (!playing) return;

  s.hp -= lv.hit;

  if (s.hp > 0) {
    draw(s);
    return;
  }

  s.hp = 0;
  draw(s);

  s.score++;
  s.msg.textContent = OK;
  SD.play(SE);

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
    s.met.style.transform = `scale(${s.base * s.scale}) rotate(${deg}deg)`;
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
   ・disp は「リザルトに出す文字」。DBに入るのは score の数字だけなので、
     単位を付けた見せ方（例：12 個）はこちらで渡す。省いてもよい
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
    frm.appendChild(hide("disp" + (p + 1), pls[p].score + " 個"));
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
