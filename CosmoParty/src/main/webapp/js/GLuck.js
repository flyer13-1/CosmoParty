/* ==========================================================
   GLuck.js  二者択一（SAFEな側を選んで生き残る）
   ・元は task-ogino で作られたものを、ほかのゲーム画面と同じ形
     （ES Module・人数選択・リザルトへPOST）に合わせたもの
   ・baseMove.js は使わない。カーソルで項目を選ぶ画面ではないので、
     コントローラは gamepadAPI から直接見る

   【ルール】
     ・画面は上が A、下が B の2つに分かれている
     ・自分のコントローラの十字キー（左スティックでも可）で自分のアバターを動かす
     ・1ラウンドの長さは難易度で決まる（easy 7秒 / normal 5秒 / hard 3秒）。
       時間切れになった瞬間に SAFE な側が決まり、
       そこにいなかった人は脱落（爆発）
     ・SAFE の選び方（誰がどこにいるかは見ない）
       　- 同じ側が3回続かないようにする
       　- A と B の回数が2回以上かたよったら、少ない側を SAFE にする
       　- それ以外はランダム
     ・全員が脱落したら終わり。残り1人になっても続け、その人も外せば脱落する
     ・点数は「越えたラウンド数」。一番多く越えた人が優勝（同じ回で一緒に
       落ちた人は同着で、リザルトの順位はP番号の小さい方が上）

   【画面の作り】
     ・人数は人数選択で決めた値（gamepadAPI が覚えている）
     ・Pのアバターは、このファイルが読み込み時に人数ぶん作る。
       JSPには入れ物の div（#players）だけ置いてある
     ・アバターの絵は登録の色のもの。対応表は gamepadAPI が持っている

   【リザルトへ渡すもの】GTap.js / GChikin.js と同じ
     ・rank1〜rankN   … 1位から順のP番号
     ・score1〜scoreN … そのPの生き残ったラウンド数（P番号ごと。順位の順ではない）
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
                          data-image-path は画像フォルダのURL
                          data-game       はこのゲームの game.id（GLuckCon が入れる）
                          data-lv         は難易度の名前（easy / normal / hard）。
                                          ゲーム選択で決めた値がセッションに
                                          入っているので、JSPがそれを渡す
     #players           … Pのアバターを入れる枠
     #areaA / #areaB    … 上半分・下半分
     #roundLabel        … 今のラウンド
     #lv                … 難易度の名前（出すだけ）
     #timer             … 残り時間（秒）
     #resultText        … 判定の文
   ========================================================== */
"use strict"; //jsのモード
import * as GP from "./gamepadAPI.js";
import * as NT from "./notice.js";
// 被弾したときの音。音のファイル名は sound.js が持っているので、
// ここでは呼び名（SE）だけ知っていればよい。
// ※ sound.js は読み込むとBGMも鳴らし始めるので、この画面のJSPは
//   body に data-bgm="off" を付けて断っている（ゲームの音を邪魔しないため）
import * as SD from "./sound.js";

/* ==========================================================
   ■ 要素の宣言
   ========================================================== */

/* ---- DOM要素宣言 ---- */
const game = document.getElementById("game"); // 画面全体（属性の受け取り用）
const area = document.getElementById("players"); // Pの丸を入れる枠
const areaA = document.getElementById("areaA"); // 上半分
const areaB = document.getElementById("areaB"); // 下半分
const roundText = document.getElementById("roundLabel"); // 今のラウンド
const lvText = document.getElementById("lv"); // 難易度（出すだけ）
const timeText = document.getElementById("timer"); // 残り時間
const msg = document.getElementById("resultText"); // 判定の文

/* ---- 変数・定数宣言 ---- */
const RSURL = "ResultCon"; // リザルトの入口（同じ階層なので相対で足りる）
const IMG = game.dataset.imagePath || ""; // 画像フォルダのURL（JSPが入れる）
const GAME = game.dataset.game || ""; // このゲームの game.id（JSPが入れる）

// 難易度ごとの設定。ゲーム選択（またはランダム）で選んだ難易度の名前が
// JSPから data-lv で来るので、それで引く
//   round … 1ラウンドの長さ（秒）。短いほど動いて迷う余裕が無くなる
// ※ SAFE の決め方（下の pick）は難易度では変えない。
//   どの難易度でも「かたよらない」ままにしておく
const LV = {
  easy: { round: 7 },
  normal: { round: 5 }, // 元のゲームの本番の値
  hard: { round: 3 },
};

const LVD = "normal"; // 難易度が来なかったとき（画面を直接開いた）の既定

// この回の難易度。LV に無い名前が来ても既定に落とすので、画面は必ず動く
const lv = LV[game.dataset.lv] || LV[LVD];

const ROUND = lv.round; // 1ラウンドの長さ（秒）
const SHOW = 2500; // 判定を見せる時間（ミリ秒）

// 被弾したときの効果音の呼び名（sound.js の SRC）。
// 同じラウンドで何人やられても鳴らすのは1回だけ（人数ぶん重なるのを防ぐ）
const SE = "explode";
const END_WAIT = 2500; // 優勝を見せる時間（ミリ秒）。経ったらリザルトへ

const SPD = 0.18; // 移動の速さ（1秒で画面の何割動くか）
const DZ = 0.18; // スティックの遊び（これ以下は動かさない）

// 移動に使う十字キーのボタン番号（gamepadAPI の並びは baseMove.js と同じ）
const UP = 12;
const DW = 13;
const LF = 14;
const RT = 15;

// 画面の端。アバターと、その上下に出すP番号・名前が切れないよう内側で止める
const MNX = 0.06;
const MXX = 0.94;
const MNY = 0.12;
const MXY = 0.88;

// キーボードでも動かすか。本番はコントローラだけなので false。
// 手元で動きを見るときだけ true にする（1P = W / A / S / D）
const KBD = false;
const KEYS = ["w", "a", "s", "d"];

// P番号の札の色（P番号の順）。登録の色（アバターの絵）とは別で、
// 1P〜4Pを見分けるためのもの
const COL = ["blue", "green", "pink", "orange"];

let n = 1; // 参加人数
let pls = []; // Pごとの状態と表示（pls[0] が1P）

let round = 1; // 今のラウンド
let left = ROUND; // 残り時間（秒）
let canMove = false; // 動かせる間だけ true
let over = false; // 終わったら true

let timer = null; // 残り時間を数えるタイマー
let last = 0; // 前のフレームの時刻（動く量を時間で決めるため）

const keys = new Set(); // 今押されているキー（KBD が true のときだけ）

const hist = []; // SAFE が続いていないか見るための直近2回
let aCnt = 0; // A が SAFE になった回数
let bCnt = 0; // B が SAFE になった回数

/* ==========================================================
   ■ 初期化
   ========================================================== */

/* ----------------------------------------------------------
   init(): 画面を開いたときの準備
   1. 人数選択で決めた人数を取り出す
   2. Pのアバターを人数ぶん作る
   3. コントローラが抜けたときに呼ばれる関数を登録する
   4. 今の難易度を出す（textContent で入れる。属性から来た文字なので、
      HTMLとして読ませない）
   5. 1ラウンド目を始めて、見張りを動かし始める
   ※ 呼び出しはファイルの一番最後（下の「起動」）
   ---------------------------------------------------------- */
function init() {
  n = GP.getTar(); // 1.

  for (let p = 0; p < n; p++) pls.push(mkBox(p)); // 2.

  GP.onCut(cut); // 3.

  // 知らない名前が来たときは既定で動くので、画面にも既定の名前を出す
  lvText.textContent = LV[game.dataset.lv] ? game.dataset.lv : LVD; // 4.

  start(); // 5.

  last = performance.now();
  window.requestAnimationFrame(loop);
}

/* ----------------------------------------------------------
   mkBox(p): Pひとりぶんのアバターを作って画面に足し、状態を返す
   ・絵は登録のときに選んだ色のアバター。どの色がどの画像かは
     gamepadAPI が持っている（GP.ava）。未ログインは黒
   ・名前はログインしていればその名前、していなければ guest
   ・P番号の札の色（1P〜4P）は登録の色とは別で、人を見分けるためのもの
   ・初めの位置は上下に振り分ける（偶数Pは下から始める）
   ---------------------------------------------------------- */
function mkBox(p) {
  const el = document.createElement("div");
  el.className = "player";

  // アバターの絵
  const img = document.createElement("img");
  img.className = "pava";
  img.src = IMG + GP.ava(p);
  img.alt = ""; // 誰かは下の名前で分かるので、絵には読み上げを付けない

  // P番号の札
  const no = document.createElement("span");
  no.className = "pno " + COL[p % COL.length];
  no.textContent = `${p + 1}P`;

  // 名前は textContent で入れる（DBから来た名前をHTMLとして読ませないため）
  const who = document.createElement("span");
  who.className = "pname";
  who.textContent = GP.pl(p).name;

  el.appendChild(img);
  el.appendChild(no);
  el.appendChild(who);
  area.appendChild(el);

  // 初めの位置。奇数Pは上（A）、偶数Pは下（B）から始めて、横にずらして重ねない
  const y = p % 2 === 0 ? 0.25 : 0.75;

  const s = {
    el: el,
    x: 0.2 + (p % 2) * 0.45 + Math.floor(p / 2) * 0.15,
    y: y,
    side: y < 0.5 ? "A" : "B", // 今いる側（A か B）
    alive: true, // 生き残っているか
    pass: 0, // 生き残ったラウンド数（点数）
  };

  move(s); // 位置を画面に反映

  return s;
}

/* ==========================================================
   ■ 進行機能
   ========================================================== */

/* ----------------------------------------------------------
   start(): 1ラウンドの始め。表示を戻して残り時間を数え始める
   ---------------------------------------------------------- */
function start() {
  if (over) return;

  canMove = true;
  left = ROUND;

  timeText.textContent = String(left);
  roundText.textContent = "ROUND " + round;
  msg.textContent = "";

  areaA.classList.remove("areaSafe", "areaDanger");
  areaB.classList.remove("areaSafe", "areaDanger");

  pls.forEach((s) => {
    if (s.alive) s.el.classList.remove("safePlayer");
  });

  if (timer !== null) window.clearInterval(timer);

  timer = window.setInterval(tick, 1000);
}

/* ----------------------------------------------------------
   tick(): 1秒ごとに残り時間を減らす。0になったら判定
   ---------------------------------------------------------- */
function tick() {
  left--;
  timeText.textContent = String(left);

  if (left > 0) return;

  window.clearInterval(timer);
  timer = null;

  judge();
}

/* ----------------------------------------------------------
   judge(): SAFE な側を決めて、そこにいない人を脱落させる
   ・生き残った人は、このラウンドを越えたので点数が1増える
   ---------------------------------------------------------- */
function judge() {
  canMove = false;

  const safe = pick();

  if (safe === null) {
    finish();
    return;
  }

  if (safe === "A") {
    areaA.classList.add("areaSafe");
    areaB.classList.add("areaDanger");
  } else {
    areaB.classList.add("areaSafe");
    areaA.classList.add("areaDanger");
  }

  let shot = false; // このラウンドで誰か被弾したか

  pls.forEach((s) => {
    if (!s.alive) return;

    if (s.side === safe) {
      s.pass = round; // ここまで生き残った
      s.el.classList.add("safePlayer");
    } else {
      s.alive = false;
      shot = true;
      boom(s);
    }
  });

  if (shot) SD.play(SE);

  const alive = pls.filter((s) => s.alive).length;

  msg.textContent = `SAFE : ${safe}　残り ${alive}人`;

  window.setTimeout(next, SHOW);
}

/* ----------------------------------------------------------
   next(): 次のラウンドへ。全員が脱落したら終わり
   ・残り1人になっても続ける。その人も当たり外れを引くので、
     どこまで行けたかがラウンド数として残る
   ---------------------------------------------------------- */
function next() {
  if (!pls.some((s) => s.alive)) {
    finish();
    return;
  }

  round++;
  start();
}

/* ----------------------------------------------------------
   finish(): 終わり。優勝を出してから、少し待ってリザルトへ
   ・全員脱落してから来るので、生き残りで優勝は決められない。
     一番多くのラウンドを越えた人を優勝にする
   ・同じラウンドで一緒に落ちた人は同着として両方の番号を出す
     （リザルトの順位は rank() が P番号の小さい順に並べる）
   ---------------------------------------------------------- */
function finish() {
  if (over) return;

  over = true;
  canMove = false;
  keys.clear();

  if (timer !== null) {
    window.clearInterval(timer);
    timer = null;
  }

  timeText.textContent = "終了";

  // 一番多く越えたラウンド数と、そこまで行った人（複数いることがある）
  const best = Math.max(...pls.map((s) => s.pass));
  const win = [];

  pls.forEach((s, p) => {
    if (s.pass === best) win.push(p);
  });

  if (win.length === 1) {
    msg.textContent =
      `${win[0] + 1}P ${GP.pl(win[0]).name} の勝ち！` + `（${best} ラウンド）`;
  } else {
    msg.textContent =
      win.map((p) => `${p + 1}P`).join("・") + `　${best} ラウンドで同着`;
  }

  window.setTimeout(send, END_WAIT);
}

/* ==========================================================
   ■ SAFE を決める機能（かたよらせないための決まり）
   ========================================================== */

/* ----------------------------------------------------------
   pick(): このラウンドの SAFE な側（"A" か "B"）を返す
   ・同じ側が3回続かないようにする
   ・A と B の回数が2回以上かたよったら、少ない側にする
   ・それ以外はランダム
   ・誰がどこにいるかは見ない。元は「生き残りが片側だけなら全滅しない
     ようにその側を SAFE にする」という決まりがあったが、終わり方を
     「全員が脱落したら終わり」に変えたので外した。
     残していると最後の1人は必ず自分のいる側が SAFE になり、
     いつまでも脱落せず終わらない
   ---------------------------------------------------------- */
function pick() {
  if (!pls.some((s) => s.alive)) return null;

  if (aCnt - bCnt >= 2) return mark("B");
  if (bCnt - aCnt >= 2) return mark("A");

  const i = hist.length;

  if (i >= 2 && hist[i - 1] === hist[i - 2]) {
    return mark(hist[i - 1] === "A" ? "B" : "A");
  }

  return mark(Math.random() < 0.5 ? "A" : "B");
}

/* ----------------------------------------------------------
   mark(side): 選んだ側を数えて覚えておく（かたよりを見るため）
   ---------------------------------------------------------- */
function mark(side) {
  hist.push(side);
  if (hist.length > 2) hist.shift();

  if (side === "A") aCnt++;
  else bCnt++;

  return side;
}

/* ==========================================================
   ■ 移動機能
   ========================================================== */

/* ----------------------------------------------------------
   go(s, dx, dy, dt): そのPを動かす
   ・dx / dy は -1〜1。dt は前のフレームからの秒数
   ・斜めが速くならないように長さを1までにそろえる
   ・上半分にいれば A、下半分にいれば B
   ---------------------------------------------------------- */
function go(s, dx, dy, dt) {
  if (!canMove || !s.alive) return;
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) return;

  if (Math.abs(dx) < DZ) dx = 0;
  if (Math.abs(dy) < DZ) dy = 0;
  if (dx === 0 && dy === 0) return;

  const len = Math.hypot(dx, dy);

  if (len > 1) {
    dx /= len;
    dy /= len;
  }

  s.x = Math.max(MNX, Math.min(MXX, s.x + dx * SPD * dt));
  s.y = Math.max(MNY, Math.min(MXY, s.y + dy * SPD * dt));

  s.side = s.y < 0.5 ? "A" : "B";

  move(s);
}

/* ----------------------------------------------------------
   move(s): そのPの丸を今の位置に置く
   ---------------------------------------------------------- */
function move(s) {
  s.el.style.left = s.x * 100 + "%";
  s.el.style.top = s.y * 100 + "%";
}

/* ==========================================================
   ■ 監視ループ機能
   ========================================================== */

/* ----------------------------------------------------------
   loop(now): 画面の更新ごとに呼ばれる。コントローラを見るのはここだけ
   1. コントローラを読む
   2. 参加しているPぶん、自分のコントローラの向きで自分の丸を動かす
      ・十字キーと左スティックのどちらでも動く
      ・GP.pad(p) は、そのPに割り当てたコントローラが今つながっている
        ときだけ返る。抜けていれば null なので動かない
   3. KBD が true のときだけ、1Pはキーボードでも動く
   ※ GP.poll() を呼ぶのはこの関数だけにすること
   ---------------------------------------------------------- */
function loop(now) {
  // 1秒より長く止まっていた（タブが隠れていた）ときに飛ばないよう上限をつける
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;

  GP.poll(); // 1.

  if (canMove) {
    for (let p = 0; p < n; p++) {
      // 2.
      const g = GP.pad(p);
      if (!g) continue;

      let dx = Number(g.axes[0] ?? 0);
      let dy = Number(g.axes[1] ?? 0);

      if (GP.hold(g.index, LF)) dx = -1;
      if (GP.hold(g.index, RT)) dx = 1;
      if (GP.hold(g.index, UP)) dy = -1;
      if (GP.hold(g.index, DW)) dy = 1;

      go(pls[p], dx, dy, dt);
    }

    if (KBD && pls[0]) {
      // 3.
      let dx = 0;
      let dy = 0;

      if (keys.has("a")) dx -= 1;
      if (keys.has("d")) dx += 1;
      if (keys.has("w")) dy -= 1;
      if (keys.has("s")) dy += 1;

      go(pls[0], dx, dy, dt);
    }
  }

  if (!over) window.requestAnimationFrame(loop);
}

/* ----------------------------------------------------------
   key(e): キーボードの押し下げ・離しを覚える（KBD が true のときだけ）
   ---------------------------------------------------------- */
function key(e) {
  if (!KBD) return;

  const k = e.key.toLowerCase();
  if (!KEYS.includes(k)) return;

  e.preventDefault();

  if (e.type === "keydown") keys.add(k);
  else keys.delete(k);
}

/* ==========================================================
   ■ 終わったあと
   ========================================================== */

/* ----------------------------------------------------------
   odds(pass): リザルトに出す文字。越えたラウンド数を分数にする
   ・1ラウンドなら 1/2、2ラウンドなら 1/4、3ラウンドなら 1/8。
     1ラウンドごとに二者択一（当たる確率は半分）なので、
     そこまで生き残れる割合がそのまま 1/2のべき乗 になる
   ・ラウンド数そのままより「どれだけ運が良かったか」が伝わるため、
     リザルトにはこちらを出す（点はラウンド数のままDBに残る）
   ・1つも越えられなかった人は 1/1（最初の二者択一で落ちた）
   ---------------------------------------------------------- */
function odds(pass) {
  return `1/${2 ** pass}`;
}

/* ----------------------------------------------------------
   send(): 順位と点数をリザルトへ送る（GTap.js / GChikin.js と同じ形）
   ・aタグでは行けないので form を作って POST する
     （GETのクエリにすると、結果がURLに出てしまう）
   ・rank1 が1位のP番号。score と name と col はP番号ごと
   ・name と col はDBと画像に使う。サーバは誰がログインしているかを
     持っていない（ログインの結果はブラウザ側にしかない）ので、ここで渡す
   ・disp はリザルトに出す文字（例：1/8）。DBに入るのは score だけ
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
    frm.appendChild(hide("score" + (p + 1), pls[p].pass));
    frm.appendChild(hide("disp" + (p + 1), odds(pls[p].pass)));
    frm.appendChild(hide("name" + (p + 1), GP.pl(p).name));
    frm.appendChild(hide("col" + (p + 1), GP.pl(p).col));
  }

  if (GAME !== "") frm.appendChild(hide("game", GAME));

  document.body.appendChild(frm);
  frm.submit();
}

/* ----------------------------------------------------------
   rank(): 生き残ったラウンド数の多い順に並べたP番号（0始まり）の配列
   ・同じラウンド数（同じ回で落ちた）なら、P番号の小さい方を上にする
   ---------------------------------------------------------- */
function rank() {
  const ps = [];
  for (let p = 0; p < n; p++) ps.push(p);

  ps.sort((a, b) => {
    const d = pls[b].pass - pls[a].pass;
    return d !== 0 ? d : a - b;
  });

  return ps;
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
   ■ 演出機能
   ========================================================== */

/* ----------------------------------------------------------
   boom(s): 脱落の爆発（見た目だけ）
   ・丸の今いる場所に出すので、画面の座標を取ってから置く
   ---------------------------------------------------------- */
function boom(s) {
  s.el.classList.add("out");

  const r = s.el.getBoundingClientRect();

  const e = document.createElement("div");
  e.className = "explosion";
  e.style.left = r.left + r.width / 2 + "px";
  e.style.top = r.top + r.height / 2 + "px";

  document.body.appendChild(e);

  window.setTimeout(() => (s.el.style.display = "none"), 500);
  window.setTimeout(() => e.remove(), 1000);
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
   ■ 起動（必ず最後に書く）
   ========================================================== */
init();
window.addEventListener("keydown", key);
window.addEventListener("keyup", key);
window.addEventListener("blur", () => keys.clear());
