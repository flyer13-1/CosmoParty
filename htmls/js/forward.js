/* ==========================================================
   forward.js  コントローラでの画面操作（Memberに入る前の画面の共通部品）
   ・対象は タイトル / ユーザー登録 / 設定 / スコア / モード選択 など、
     「カーソルを動かして決定する」だけの画面。
     Member 以降（Pごとに同時に動かす画面）は Member.js / Login.js の担当
   ・コントローラの読み取りは gamepadAPI.js、通知は notice.js に任せる。
     このファイルは「カーソルの位置」と「押されたときの動き」だけを持つ
   ・poll() を毎フレーム1回だけ呼ぶのはこのファイル（notice.js の
     「ボタンで消す」もこのループが前提。使う側は poll を呼ばないこと）
   ・カーソルの枠（.navOn）は自分で <style> を差し込む。
     HTML と CSS には何も書き足さなくてよい（notice.js と同じ作り）
   ・Member より前は、まだどのコントローラが何Pかを決めていないので、
     つながっているどのコントローラでも操作できる（1台で進めてよい）

   【HTML側の前提】
     data-fwd       … 操作できる項目に付ける（上から順にカーソルが回る）
     data-fwd-back  … Bボタンで押す項目（無ければ history.back()）
     data-fwd-ok    … STARTボタンで押す項目（無ければ何もしない）
   項目の種類は中身から自分で見分ける
     btn … button / a など            → Aで押す（click）
     txt … text / password の入力欄    → Aでキーボード入力に入る
     rad … ラジオを含むまとまり        → ←→で選ぶ
     rng … range の入力欄（音量など）  → ←→で増減
   ========================================================== */
"use strict"; //jsのモード
import * as GP from "./gamepadAPI.js";
import { notice } from "./notice.js";

/* ==========================================================
   ■ 要素の宣言
   ========================================================== */

/* ---- DOM要素宣言 ---- */
let itms = []; // 操作できる項目 [{ el, kd }]（set() で集める）

/* ---- 変数・定数宣言 ---- */
const SEL = "[data-fwd]"; // 項目の目印
const CSS = "cptyFwdCss"; // 差し込む style の id
const ONC = "fwdOn"; // カーソルが当たっている項目に付ける class

const UP = 12; // ↑（カーソル移動）
const DW = 13; // ↓（カーソル移動）
const LF = 14; // ←（項目の中の増減）
const RT = 15; // →（項目の中の増減）
const DEC = 0; // A（決定）
const BCK = 1; // B（戻る / 入力をやめる）
const OKB = 9; // START（data-fwd-ok を押す）

const RP0 = 400; // 押しっぱなしで連続入力が始まるまで（ミリ秒）
const RPT = 130; // 連続入力の間隔（ミリ秒）
const STP = 5; // range を1回で動かす量

let pos = 0; // 今カーソルが当たっている項目の番号
let raf = null; // requestAnimationFrame の番号（null なら止まっている）
let edt = false; // 文字入力中か（true の間はカーソルを動かさない）
let repB = -1; // 押しっぱなしを見ているボタン番号
let repT = 0; // 次に連続入力を効かせる時刻

let fixF = null; // 決定のときに呼ぶ関数（使う側が onFix で登録）
let bakF = null; // 戻るのときに呼ぶ関数（使う側が onBack で登録）

/* ==========================================================
   ■ 共通機能（見た目を作る）
   ========================================================== */

/* ----------------------------------------------------------
   mkCss(): カーソルの枠を <style> として head に差し込む（1回だけ）
   ・px 指定にしてある。画面ごとの CSS に手を入れずに使えるようにするため
   ---------------------------------------------------------- */
function mkCss() {
  if (document.getElementById(CSS)) return; // すでに差し込み済み

  const s = document.createElement("style");
  s.id = CSS;
  s.textContent = `
.${ONC} {
  outline: 3px solid #ffd54f;   /* 入力確認の光る色と合わせる */
  outline-offset: 2px;
  border-radius: 4px;
}
.${ONC}.fwdEdt {
  outline-color: #69db7c;       /* キーボード入力中は色を変える */
}`;
  document.head.appendChild(s);
}

/* ==========================================================
   ■ 共通機能（項目の判別）
   ========================================================== */

/* ----------------------------------------------------------
   isTxt(el): 文字を打ち込む入力欄か
   ---------------------------------------------------------- */
function isTxt(el) {
  if (!el || el.tagName !== "INPUT") return false;
  return el.type === "text" || el.type === "password";
}

/* ----------------------------------------------------------
   kind(el): 項目の種類を中身から見分ける（btn / txt / rad / rng）
   ---------------------------------------------------------- */
function kind(el) {
  if (isTxt(el)) return "txt";
  if (el.tagName === "INPUT" && el.type === "range") return "rng";
  if (el.querySelector && el.querySelector('input[type="radio"]')) return "rad";
  return "btn";
}

/* ----------------------------------------------------------
   rads(el): その項目の中のラジオの配列（rad のときだけ使う）
   ---------------------------------------------------------- */
function rads(el) {
  return Array.from(el.querySelectorAll('input[type="radio"]'));
}

/* ----------------------------------------------------------
   fire(el, t): 使う側のイベントリスナに「人が触った」と同じ形で知らせる
   （ラジオや range を JS から変えても change / input は自動では出ない）
   ---------------------------------------------------------- */
function fire(el, t) {
  el.dispatchEvent(new Event(t, { bubbles: true }));
}

/* ==========================================================
   ■ 表示機能
   ========================================================== */

/* ----------------------------------------------------------
   draw(): カーソルの枠を付け直す
   ・画面の外に出ている項目は見える位置まで寄せる
   ---------------------------------------------------------- */
function draw() {
  itms.forEach((it, i) => {
    it.el.classList.toggle(ONC, i === pos);
    it.el.classList.toggle("fwdEdt", i === pos && edt);
  });
  const c = itms[pos];
  if (c && c.el.scrollIntoView) c.el.scrollIntoView({ block: "nearest" });
}

/* ==========================================================
   ■ カーソル機能
   ========================================================== */

/* ----------------------------------------------------------
   set(sel): 操作できる項目を集め直す（画面を開いたとき・項目が増えたとき）
   sel を省略すると [data-fwd]。見つからなければ 0 を返す
   ---------------------------------------------------------- */
function set(sel = SEL) {
  mkCss();

  // 隠れている項目（display:none の中にあるもの）は飛ばす
  itms = Array.from(document.querySelectorAll(sel))
    .filter((el) => el.offsetParent !== null || el === document.activeElement)
    .map((el) => ({ el: el, kd: kind(el) }));

  if (pos >= itms.length) pos = 0;
  draw();
  return itms.length;
}

/* ----------------------------------------------------------
   go(d): カーソルを d（+1 / -1）動かす。端まで行ったら反対側へ回る
   ---------------------------------------------------------- */
function go(d) {
  if (itms.length === 0) return;
  pos = (pos + d + itms.length) % itms.length;
  draw();
}

/* ----------------------------------------------------------
   cur(): 今カーソルが当たっている要素（無ければ null）
   ---------------------------------------------------------- */
function cur() {
  return itms[pos] ? itms[pos].el : null;
}

/* ==========================================================
   ■ 操作機能
   ========================================================== */

/* ----------------------------------------------------------
   adj(d): 今の項目の中身を ←→ で動かす（rad のときは選び直し、rng は増減）
   ---------------------------------------------------------- */
function adj(d) {
  const it = itms[pos];
  if (!it) return;

  if (it.kd === "rad") {
    const rs = rads(it.el);
    if (rs.length === 0) return;
    const now = rs.findIndex((r) => r.checked);
    const nxt = (now === -1 ? 0 : now + d + rs.length) % rs.length;
    rs[nxt].checked = true;
    fire(rs[nxt], "change");
    return;
  }

  if (it.kd === "rng") {
    const mn = Number(it.el.min || 0);
    const mx = Number(it.el.max || 100);
    let v = Number(it.el.value) + d * STP;
    if (v < mn) v = mn;
    if (v > mx) v = mx;
    it.el.value = String(v);
    fire(it.el, "input");
  }
}

/* ----------------------------------------------------------
   fix(): 決定（Aボタン / Enter）
   ・onFix で登録した関数が true を返したら、既定の動きはしない
   ・btn は押す。txt はキーボード入力に入る。rad / rng は ←→ の案内を出す
   ---------------------------------------------------------- */
function fix() {
  const el = cur();
  if (!el) return;
  if (fixF && fixF(el) === true) return; // 使う側で処理済み

  const kd = itms[pos].kd;

  if (kd === "txt") {
    el.focus(); // focusin で edt が true になる
    notice("キーボードで入力してください。\n終わったら Enter か Bボタンで戻ります");
    return;
  }
  if (kd === "rad" || kd === "rng") {
    notice("←→ で選んでください");
    return;
  }
  el.click();
}

/* ----------------------------------------------------------
   back(): 戻る（Bボタン / Esc）
   ・文字入力中なら入力をやめるだけ
   ・onBack で登録した関数が true を返したら、既定の動きはしない
   ・data-fwd-back があればそれを押す。無ければ1つ前のページへ
   ---------------------------------------------------------- */
function back() {
  if (edt) {
    document.activeElement.blur();
    return;
  }
  if (bakF && bakF() === true) return; // 使う側で処理済み

  const b = document.querySelector("[data-fwd-back]");
  if (b) b.click();
  else window.history.back();
}

/* ----------------------------------------------------------
   okey(): START が押されたとき。data-fwd-ok があればそれを押す
   ---------------------------------------------------------- */
function okey() {
  const o = document.querySelector("[data-fwd-ok]");
  if (o) o.click();
}

/* ---- イベントリスナ（キーボード。コントローラが無くても操作できるように） ---- */
document.addEventListener("keydown", (e) => {
  if (e.repeat) return; // 押しっぱなしの連続発生はブラウザに任せない

  // 文字入力中は、やめる操作だけ受ける（矢印はカーソル移動に使わせない）
  if (edt) {
    if (e.key === "Enter" || e.key === "Escape") {
      e.preventDefault();
      document.activeElement.blur();
    }
    return;
  }

  switch (e.key) {
    case "ArrowUp":
      e.preventDefault();
      go(-1);
      break;
    case "ArrowDown":
      e.preventDefault();
      go(1);
      break;
    case "ArrowLeft":
      e.preventDefault();
      adj(-1);
      break;
    case "ArrowRight":
      e.preventDefault();
      adj(1);
      break;
    case "Enter":
      e.preventDefault();
      fix();
      break;
    case "Escape":
      e.preventDefault();
      back();
      break;
    default:
      break;
  }
});

// 文字入力に入った / 出たを覚える（コントローラ側の操作を止めるため）
document.addEventListener("focusin", (e) => {
  edt = isTxt(e.target);
  draw();
});
document.addEventListener("focusout", () => {
  edt = false;
  draw();
});

/* ==========================================================
   ■ 監視ループ機能
   ========================================================== */

/* ----------------------------------------------------------
   anyD(b): つながっているどのコントローラでも、ボタン b を押した瞬間か
   ---------------------------------------------------------- */
function anyD(b) {
  for (let i = 0; i < GP.MAX; i++) {
    if (GP.dn(i, b)) return true;
  }
  return false;
}

/* ----------------------------------------------------------
   anyH(b): つながっているどのコントローラでも、ボタン b を押している間か
   ---------------------------------------------------------- */
function anyH(b) {
  for (let i = 0; i < GP.MAX; i++) {
    if (GP.hold(i, b)) return true;
  }
  return false;
}

/* ----------------------------------------------------------
   auto(b): 押した瞬間、または押しっぱなしの連続入力なら true
   ・1回押し → すぐ効く
   ・押したまま → RP0 待ってから RPT ごとに効く（長い一覧用）
   ---------------------------------------------------------- */
function auto(b) {
  const now = performance.now();

  if (anyD(b)) {
    repB = b;
    repT = now + RP0;
    return true;
  }
  if (repB !== b) return false;
  if (!anyH(b)) {
    repB = -1; // 離された
    return false;
  }
  if (now < repT) return false;

  repT = now + RPT;
  return true;
}

/* ----------------------------------------------------------
   step(): 1フレームぶんのコントローラ操作
   ※ poll() はこの中で1回だけ呼ぶ（loop の頭）
   ---------------------------------------------------------- */
function step() {
  // 文字入力中はキーボードに譲る。Bだけ受けて入力をやめられるようにする
  if (edt) {
    if (anyD(BCK)) back();
    return;
  }

  if (auto(UP)) go(-1);
  if (auto(DW)) go(1);
  if (auto(LF)) adj(-1);
  if (auto(RT)) adj(1);

  if (anyD(DEC)) fix();
  if (anyD(BCK)) back();
  if (anyD(OKB)) okey();
}

/* ----------------------------------------------------------
   loop(): 毎フレーム呼ばれる
   1. コントローラを読む（フレームの頭で1回だけ）
   2. 操作を受け付ける
   3. 次のフレームへ
   ---------------------------------------------------------- */
function loop() {
  GP.poll(); // 1.
  step(); // 2.
  raf = requestAnimationFrame(loop); // 3.
}

/* ----------------------------------------------------------
   run(): 操作の受け付けを始める（項目をまだ集めていなければ集める）
   ---------------------------------------------------------- */
function run() {
  if (itms.length === 0) set();
  if (raf === null) raf = requestAnimationFrame(loop);
}

/* ----------------------------------------------------------
   stop(): 操作の受け付けを止める（画面を切り替えるときなど）
   ---------------------------------------------------------- */
function stop() {
  if (raf !== null) cancelAnimationFrame(raf);
  raf = null;
}

/* ==========================================================
   ■ 差し替え機能（画面ごとの事情にあわせる）
   ========================================================== */

/* ----------------------------------------------------------
   onFix(fn): 決定のときに呼ぶ関数を登録する。fn は当たっている要素を受け取る。
   fn が true を返したら、このファイルの既定の動き（click など）はしない
   ---------------------------------------------------------- */
function onFix(fn) {
  fixF = fn;
}

/* ----------------------------------------------------------
   onBack(fn): 戻るのときに呼ぶ関数を登録する。
   true を返したら、既定の動き（data-fwd-back / history.back）はしない
   ---------------------------------------------------------- */
function onBack(fn) {
  bakF = fn;
}

/* ==========================================================
   ■ 公開する関数（export したものだけ外から使える）
   itms / pos / raf / edt などの内部の状態は export しないので、
   外から直接書き換えられない。
   ========================================================== */
export { set, run, stop, go, adj, fix, back, cur, onFix, onBack };
