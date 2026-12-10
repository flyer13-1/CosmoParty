/* ==========================================================
   test.js  通知テスト画面（notice.js の確認用）
   ES Module（export 形式）。グローバル変数は一切作らない。

   【このファイルの役目】
   ・通知を出すボタンを配線する
   ・本番の画面と同じ形の監視ループを回し、「画面が止まっていないこと」を見せる
     （フレーム数・経過秒・回る四角・クリック数・コントローラの入力）
   ・ループの頭で GP.poll() を1回だけ呼ぶ。
     notice.js の「どのボタンでも消える」判定は、この poll() の結果を見ている
   ・notice.js / gamepadAPI.js は HTML にタグを書かず、ここから import する
   ========================================================== */
"use strict"; //jsのモード
import * as NT from "./notice.js";
import * as GP from "./gamepadAPI.js";

/* ==========================================================
   ■ 要素の宣言
   ========================================================== */

/* ---- DOM要素宣言 ---- */
const frm = document.getElementById("frm"); // フレーム数
const sec = document.getElementById("sec"); // 経過秒
const avg = document.getElementById("avg"); // 1フレームの平均時間
const mx = document.getElementById("mx"); // 1フレームの最悪時間
const clk = document.getElementById("clk"); // クリック数
const shw = document.getElementById("shw"); // 表示中の通知の数
const wat = document.getElementById("wat"); // 待っている通知の数
const pads = document.getElementById("pads"); // 接続台数
const spin = document.getElementById("spin"); // 回る四角
const cnt = document.getElementById("cnt"); // 「押すと増える」ボタン
const keys = document.querySelectorAll("#pad span"); // 入力確認の枠

/* ---- 変数・定数宣言 ---- */
const T0 = performance.now(); // 画面を開いた時刻（経過秒の基準）
const SMP = 60; // フレーム時間をならす本数（直近60フレーム）
let n = 0; // フレーム数
let c = 0; // クリック数
let bef = 0; // 前フレームの時刻（フレーム時間の計算用）
let dts = []; // 直近のフレーム時間（ミリ秒）

// 通知を出すボタン [id, 押したときの処理]
const OPS = [
  ["b1", () => NT.notice("1Pのコントローラが切断されました。")],
  [
    "b2",
    () =>
      NT.notice(
        "1Pのコントローラが切断されました。\n後ろのプレイヤーを繰り上げました。",
      ),
  ],
  [
    "b3",
    () =>
      NT.notice(
        "保存内容に問題があります。コントローラーの記録が読めません。同じコントローラーが複数のPに登録されています。",
      ),
  ],
  [
    "b4",
    () => {
      // まとめて4件（クリックで消えてしまうので、積む確認は1クリックで出す）
      NT.notice("1件目: 人数が保存されていません");
      NT.notice("2件目: 2Pの idx / id が保存されていません");
      NT.notice("3件目: コントローラーの記録が読めません");
      NT.notice("4件目: 同じコントローラーが複数のPに登録されています");
    },
  ],
  [
    "b5",
    () => {
      // MAXN（4件）を超えた分は待ちに入り、KEEP（1.5秒）後に順番に出る
      for (let i = 1; i <= 6; i++) NT.notice(`${i}件目の通知`);
    },
  ],
  [
    "b6",
    () => {
      // 同じ文章の扱いを、位置の動きで見る。
      // (1) Aを5回出しても1件のまま（KEEP 未満の間は触らない）
      for (let i = 0; i < 5; i++) NT.notice("A: 同じ文章の通知");
      NT.notice("B: 別の通知");
      NT.notice("C: 別の通知");
      // (2) KEEP(1.5秒) 経過後にAをもう一度出すと、上のAが消えて一番下に出る
      //     （時間が延びるのではなく、列の最後に回る ＝ B・C の順番が繰り上がる）
      window.setTimeout(() => NT.notice("A: 同じ文章の通知"), 1600);
    },
  ],
  [
    "b11",
    () => {
      // 同じエラーが出続ける状況（ループの中で失敗し続ける等）の再現。
      // 0.5秒おきに20回＝10秒間。KEEP ごとに最下段へ回り、消えない様子が見える
      let i = 0;
      const id = window.setInterval(() => {
        NT.notice("エラーが続いています。（0.5秒おきに通知）");
        if (++i >= 20) window.clearInterval(id);
      }, 500);
      NT.notice("↓ 10秒間、同じエラーを出し続けます");
    },
  ],
  ["b9", () => NT.notice("3秒で消えます。", 3000)],
  [
    "b10",
    () => {
      // 「通知を見せてからページ遷移」の形。
      // 本番では第3引数を () => (location.href = "Mode.html") にする
      NT.notice("ログインしました。1秒後に移動します。", 1000, () =>
        NT.notice("→ ここで location.href を実行（遷移の代わりの通知）"),
      );
    },
  ],
  ["b7", () => NT.wipe()],
  [
    "b8",
    () => alert("これが alert。OK を押すまで、右の数字と四角が止まります。"),
  ],
];

/* ==========================================================
   ■ 初期化
   ========================================================== */

/* ----------------------------------------------------------
   init(): ボタンを配線する
   ---------------------------------------------------------- */
function init() {
  OPS.forEach(([id, fn]) => {
    const b = document.getElementById(id);
    if (b) b.addEventListener("click", fn);
  });

  cnt.addEventListener("click", () => {
    c++;
    clk.textContent = c; // 通知が出ている間もボタンが押せることの確認
  });
}

/* ==========================================================
   ■ 表示機能
   ========================================================== */

/* ----------------------------------------------------------
   draw(t): 画面が動いていることを示す表示を更新する
   ・alert を出すとここが止まる。通知なら止まらない
   ・1フレームの時間も出す。通知を出した状態と出していない状態で比べれば、
     notice.js のループを足したぶんの重さが見える
     （60Hz の画面なら、平均は 16.7ms あたりに張り付くのが正常。
       重くなると平均が伸びる。最悪値は読み込み直後など単発で跳ねる）
   ---------------------------------------------------------- */
function draw(t) {
  frm.textContent = n;
  sec.textContent = ((performance.now() - T0) / 1000).toFixed(1);
  spin.style.transform = `rotate(${n * 2}deg)`; // CSSアニメではなくJSで回す

  const st = NT.stat(); // 通知の状態（表示中 / 待ち）
  shw.textContent = st.now;
  wat.textContent = st.wait;

  if (bef > 0) {
    dts.push(t - bef); // 前フレームからの間隔
    if (dts.length > SMP) dts.shift(); // 古いものを捨てる
    const s = dts.reduce((a, v) => a + v, 0);
    avg.textContent = (s / dts.length).toFixed(1);
    mx.textContent = Math.max(...dts).toFixed(1);
  }
  bef = t;
}

/* ----------------------------------------------------------
   showPad(): 1台目のコントローラのボタンを、押している間だけ光らせる
   ・通知が出ている間もコントローラが読めていることの確認
   ---------------------------------------------------------- */
function showPad() {
  const gs = navigator.getGamepads
    ? Array.from(navigator.getGamepads()).filter(Boolean)
    : [];
  pads.textContent = gs.length;

  keys.forEach((e) => {
    const b = gs[0] ? gs[0].buttons[Number(e.dataset.b)] : null;
    e.classList.toggle("on", !!(b && b.pressed)); // 無い機種のボタンは消灯のまま
  });
}

/* ==========================================================
   ■ 監視ループ機能
   ========================================================== */

/* ----------------------------------------------------------
   loop(t): 毎フレーム呼ばれる（本番の画面と同じ形）
   t は requestAnimationFrame が渡すフレームの時刻（ミリ秒）
   1. コントローラを読む（フレームの頭で1回だけ）
   2. 表示を更新する
   3. 次のフレームでもう一度 loop を呼ぶ
   ---------------------------------------------------------- */
function loop(t) {
  GP.poll(); // 1. notice.js の「ボタンで消す」判定もこの結果を見る

  n++;
  draw(t); // 2.
  showPad();

  requestAnimationFrame(loop); // 3.
}

/* ==========================================================
   ■ 起動（必ず最後に書く）
   ========================================================== */
init();
requestAnimationFrame(loop); // t（フレームの時刻）を受け取るため rAF から始める
