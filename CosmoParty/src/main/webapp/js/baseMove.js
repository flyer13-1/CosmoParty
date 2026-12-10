/* ==========================================================
   baseMove.js  コントローラでの基本操作（共通）
   ・ゲーム画面のように特別な動きをしない画面（タイトル / 登録 / 設定 /
     スコア / モード選択）で使う
   ・やること
       項目を集めて仕分ける（set / kind）
       十字キーに合わせてカーソルを動かす（go）
       Aで決定、Bで戻るの動きを作る（fix / back）
       ←→ はラジオや音量の選び直しに使う（adj）
       以上を「1フレームぶん」にまとめたものを定義する（stp）
       サーバ（JSP）が入れた文を通知に出す（srv）
   ・やらないこと
       コントローラの認識・どの台が押したかの判定 … gamepadAPI の仕事
       毎フレームのループと poll() … 画面ごとのjsの仕事。
         このファイルは stp() を定義するだけで、回すのは画面側
         （Login.js と同じ形）
   ・カーソルはブラウザのフォーカスそのもの。見た目は各画面のCSSに `:focus`
     で書く（Tabで動かしたときとカーソルが一致する）
   ・キーボードは触らない。キーボードの人は Tab と Enter で操作できる

   【使い方】
   import * as GP from "./gamepadAPI.js";
   import * as BM from "./baseMove.js";

   BM.set();        // 画面を開いたときに1回。[data-fwd] を集める

   function loop() {
     GP.poll();     // フレームの頭で1回だけ
     BM.stp();      // コントローラの操作を1フレームぶん処理する
     requestAnimationFrame(loop);
   }
   loop();

   ※ 移動・決定・戻るの効果音は、このファイルが sound.js に鳴らさせる。
     この3つは全画面で同じなので、画面ごとに書かずにここ1か所にまとめた
     （画面固有の音が要るときは、その画面の js が sound.js を直接使う）
     音は stp() ではなく go / adj / fix / back の中に入れてあるので、
     ループからでも画面側から直接呼んでも、同じように鳴る

   ※ import しただけで下の2つは始まる（画面側で呼ばなくてよい）
     ・サーバ（JSP）が入れた文を通知に出す（srv）
     ・gamepadAPI のエラーを通知に出す（GP.onErr の登録）
     自前で出したい画面は、import の後に GP.onErr(自分の関数) を登録すれば
     上書きできる（gamepadAPI の登録先は1つだけなので、後勝ちになる）

   【HTML側の前提】
     data-fwd       … 操作できる項目に付ける（上から順にカーソルが回る）
     data-fwd-back  … Bボタンで押す項目（無ければ history.back()）
     data-fwd-msg   … サーバ（JSP）が文を入れる枠。例:
                      <p class="error-message" data-fwd-msg>${nameError}</p>
                      文が入っていれば通知に出して、枠は空にする
   項目の種類は中身から見分ける
     rad … ラジオを含むまとまり      → ←→ で選び直す
     rng … range の入力欄（音量など） → ←→ で増減する
     btn … それ以外（ボタン・リンク・入力欄）→ Aで押す
   ========================================================== */
"use strict"; //jsのモード
import * as GP from "./gamepadAPI.js";
import * as NT from "./notice.js";
import * as SD from "./sound.js";

/* ==========================================================
   ■ 要素の宣言
   ========================================================== */

/* ---- DOM要素宣言 ---- */
let itms = []; // 操作できる項目 [{ el, kd }]（set() で集める）

/* ---- 変数・定数宣言 ---- */
const SEL = "[data-fwd]"; // 項目の目印
const MSG = "[data-fwd-msg]"; // サーバ（JSP）が文を入れる枠の目印
const FCS = /^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/; // 元からフォーカスできるタグ

const UP = 12; // ↑（カーソル移動）
const DW = 13; // ↓（カーソル移動）
const LF = 14; // ←（項目の中の選び直し）
const RT = 15; // →（項目の中の選び直し）
const DEC = 0; // A（決定）
const BCK = 1; // B（戻る）

const STP = 5; // range を1回で動かす量

let pos = 0; // 今カーソルがある項目の番号

let fixF = null; // 決定のときに呼ぶ関数（使う側が onFix で登録）
let bakF = null; // 戻るのときに呼ぶ関数（使う側が onBack で登録）

/* ==========================================================
   ■ 初期化
   ========================================================== */

/* ----------------------------------------------------------
   init(): このファイルを import したときの準備
   1. gamepadAPI のエラーを通知に出すようにする
      （gamepadAPI は notice.js を import できないので、ここで橋渡しする。
        notice.js が gamepadAPI を import しているため、逆向きに繋ぐと
        循環参照になる。登録前に出たエラーも、登録した時点でまとめて届く）
   2. サーバ（JSP）が入れた文があれば通知に出す
   ※ 呼び出しはファイルの一番最後（下の「起動」）
   ---------------------------------------------------------- */
function init() {
  GP.onErr((m) => NT.notice(m)); // 1.
  srv(); // 2.
}

/* ==========================================================
   ■ 共通機能（項目の判別）
   ========================================================== */

/* ----------------------------------------------------------
   kind(el): 項目の種類を中身から見分ける（rad / rng / btn）
   ---------------------------------------------------------- */
function kind(el) {
  if (el.tagName === "INPUT" && el.type === "range") return "rng";
  if (el.querySelector && el.querySelector('input[type="radio"]')) return "rad";
  return "btn";
}

/* ----------------------------------------------------------
   fire(el, t): 使う側のイベントリスナに「人が触った」と同じ形で知らせる
   （ラジオや range を JS から変えても change / input は自動では出ない）
   ---------------------------------------------------------- */
function fire(el, t) {
  el.dispatchEvent(new Event(t, { bubbles: true }));
}

/* ==========================================================
   ■ 通知機能（サーバが入れた文）
   ========================================================== */

/* ----------------------------------------------------------
   srv(sel): サーバ（JSP）が入れた文を拾って通知に出す
   sel を省略すると [data-fwd-msg]。出した件数を返す
   ・JSPは <p class="error-message" data-fwd-msg>${nameError}</p> のように
     書く。エラーが無ければ空文字が入るので、何も起きない
   ・htmls の .html を単体で開いたときも枠は空なので、何も起きない
   ・出したあとは枠を空にする（画面と通知の二重表示にしないため）
   ・複数あれば1件の通知にまとめる（通知が並んで流れないように）
   ---------------------------------------------------------- */
function srv(sel = MSG) {
  const ms = []; // 枠に入っていた文

  document.querySelectorAll(sel).forEach((el) => {
    const t = el.textContent.trim();
    if (t === "") return;
    ms.push(t);
    el.textContent = "";
  });

  if (ms.length > 0) NT.notice(ms.join("\n"));
  return ms.length;
}

/* ==========================================================
   ■ カーソル機能
   ========================================================== */

/* ----------------------------------------------------------
   set(sel): 操作できる項目を集め直して、先頭にカーソルを置く
   sel を省略すると [data-fwd]。見つかった項目数を返す
   ・隠れている項目（display:none の中にあるもの）は飛ばす
   ・disabled の項目も飛ばす。フォーカスを受け取れないのでカーソルが消え、
     click() も効かないため。→ disabled が外れたら set() を呼び直すこと
   ・div など元からフォーカスできないタグには tabindex を付ける。
     付けないと focus() が効かず、カーソルが消える
   ---------------------------------------------------------- */
function set(sel = SEL) {
  itms = Array.from(document.querySelectorAll(sel))
    .filter((el) => el.offsetParent !== null && !el.disabled)
    .map((el) => {
      if (!el.hasAttribute("tabindex") && !FCS.test(el.tagName))
        el.tabIndex = 0;
      return { el: el, kd: kind(el) };
    });

  pos = 0;
  if (itms.length > 0) itms[0].el.focus();
  return itms.length;
}

/* ----------------------------------------------------------
   cur(): 今カーソルがある要素（無ければ null）
   ---------------------------------------------------------- */
function cur() {
  return itms[pos] ? itms[pos].el : null;
}

/* ----------------------------------------------------------
   go(d): カーソルを d（+1 / -1）動かす。端まで行ったら反対側へ回る
   ・Tabやマウスで動かされていたら、その位置から数え直す
     （カーソル＝フォーカスなので、ずれたままにしない）
   ---------------------------------------------------------- */
function go(d) {
  if (itms.length === 0) return;

  const now = itms.findIndex((it) => it.el === document.activeElement);
  if (now !== -1) pos = now;

  pos = (pos + d + itms.length) % itms.length;
  itms[pos].el.focus();

  SD.play("move");
}

/* ==========================================================
   ■ 操作機能
   ========================================================== */

/* ----------------------------------------------------------
   adj(d): 今の項目の中身を ←→ で動かす（rad は選び直し、rng は増減）
   ・それ以外の項目では何もしない
   ---------------------------------------------------------- */
function adj(d) {
  const it = itms[pos];
  if (!it) return;

  if (it.kd === "rad") {
    const rs = it.el.querySelectorAll('input[type="radio"]');
    if (rs.length === 0) return;

    let now = -1;
    for (let i = 0; i < rs.length; i++) {
      if (rs[i].checked) now = i;
    }
    const nxt = (now === -1 ? 0 : now + d + rs.length) % rs.length;

    rs[nxt].checked = true;
    fire(rs[nxt], "change");
    SD.play("move");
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
    SD.play("move");
  }
}

/* ----------------------------------------------------------
   fix(): 決定（Aボタン）
   ・onFix で登録した関数が true を返したら、ここでは何もしない
   ・rad / rng は ←→ で動かすものなので、押し方を通知で案内する
   ・それ以外は押す（ボタン・リンク・入力欄）
   ・音は「押せたとき」だけ鳴らす。rad / rng は押せないものなので
     鳴らさない（案内の通知だけ出す）
   ---------------------------------------------------------- */
function fix() {
  const it = itms[pos];
  if (!it) return;
  if (fixF && fixF(it.el) === true) {
    SD.play("decide"); // 使う側で処理済み。押せてはいるので鳴らす
    return;
  }

  if (it.kd === "rad" || it.kd === "rng") {
    NT.notice("←→ で選んでください");
    return;
  }

  SD.play("decide");
  it.el.click();
}

/* ----------------------------------------------------------
   back(): 戻る（Bボタン）
   ・onBack で登録した関数が true を返したら、ここでは何もしない
   ・data-fwd-back があればそれを押す。無ければ1つ前のページへ
   ---------------------------------------------------------- */
function back() {
  if (bakF && bakF() === true) {
    SD.play("back"); // 使う側で処理済み。戻ってはいるので鳴らす
    return;
  }

  SD.play("back");

  const b = document.querySelector("[data-fwd-back]");
  if (b) b.click();
  else window.history.back();
}

/* ==========================================================
   ■ 進行機能（画面側のループから呼ぶ）
   ========================================================== */

/* ----------------------------------------------------------
   stp(): コントローラの操作を1フレームぶん処理する
   ・gamepadAPI.poll() のあとに、1フレームに1回だけ呼ぶ
   ・押されたかの判定は gamepadAPI.anyDn(ボタン番号) に任せる。
     どの台で押されたかは見ない（Memberより前はPを決めていないため）
   ・何をしたかの名前を返す（"up" / "down" / "left" / "right" /
     "fix" / "back"）。何も押されていなければ null
   ・同時に押されていても、効くのは上に書いてあるもの1つだけ
   ---------------------------------------------------------- */
function stp() {
  if (GP.anyDn(UP)) {
    go(-1);
    return "up";
  }
  if (GP.anyDn(DW)) {
    go(1);
    return "down";
  }
  if (GP.anyDn(LF)) {
    adj(-1);
    return "left";
  }
  if (GP.anyDn(RT)) {
    adj(1);
    return "right";
  }
  if (GP.anyDn(DEC)) {
    fix();
    return "fix";
  }
  if (GP.anyDn(BCK)) {
    back();
    return "back";
  }
  return null;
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
   itms / pos / fixF / bakF などの内部の状態は export しないので、
   外から直接書き換えられない。
   ========================================================== */
export { set, stp, go, adj, fix, back, cur, srv, onFix, onBack };

/* ==========================================================
   ■ 起動（必ず最後に書く）
   ========================================================== */
init();
