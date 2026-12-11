/* ==========================================================
   Login.js  人数選択画面のログイン部分（参加人数分が同時並行で進む）
   ES Module（export 形式）。グローバル変数は一切作らない。

   【設計メモ】
   ・コントローラの読み取りとログイン結果の保持は gamepadAPI.js 側。
     このファイルは「ログインの列の表示」と「各Pの操作の進行」を担当する
   ・列（.loginPlayer）と中の要素は HTML にある。このファイルが触るのは
     列の表示/非表示と、名前の option・パスワードの表示・説明文だけ
   ・#loginPlace 自体の表示切り替えはフェーズの話なので Member.js 側が持つ
   ・名前の一覧は読み込み時に自分で取りに行く。使う側は rdy() で待てる
   ・poll() はこのファイルからは呼ばない。1フレームに2回呼ぶと
     gamepadAPI 側の「押した瞬間」の判定が消えるため
     → 画面側のループが毎フレーム GP.poll() を呼んでいることが前提

   【Pごとの進み方】st = "name" → "pw" → "wait" → "done"
     name … 名前の一覧から選ぶ（↑↓で移動 / Aで決定）
            先頭の「ゲスト」を選んだ場合は pw も wait も飛ばして done
     pw   … コマンド入力でパスワードを入れる。
            ↑→↓← = N/E/S/W と A/B/X/Y の8文字種のみ（DBjob.md の仕様）
            STARTで決定 / BACKで1字削除（空のときは name に戻る）
     wait … サーバの返事を待っている。この間はそのPの入力を受け付けない
            （返事が来る前に押した分で状態が進むと、結果と表示がずれる）
            成功 → done / 失敗 → pw に戻して理由を出す
     done … ログイン済み。BACKでやり直せる
     ※ BACK は Gamepad API の8番。パッドによって BACK / VIEW / SELECT /
       SHARE と刻印が違うが、同じ位置のボタン

   【サーバとのやりとり】相手は LoginCon（画面は返さず JSON だけ）
     GET  LoginCon           → ["TAKUTO","OGINO", …]（名前だけの配列）
     POST LoginCon           name, password（form 形式）
       成功 → {"ok":true,"name":"TAKUTO","color":3}
       失敗 → {"ok":false,"msg":"名前かパスワードが違います"}
       ※ どちらが違うかはサーバも返さない（総当たりの手がかりになるため）
     ・名前の一覧が取れなかったときは、ゲストだけで進む（仮の名前は出さない）
     ・色（color）は gamepadAPI に預ける（GP.lgin の第4引数）。ゲストと、
       色が決まっていない人は 0。ゲームの画面は 0 ならP番号ごとの既定色を使う

   ※ パスワードは保存しない。送ったらすぐ変数から消す
   ========================================================== */
"use strict"; //jsのモード
import * as GP from "./gamepadAPI.js";
import * as NT from "./notice.js";

/* ==========================================================
   ■ 要素の宣言
   ========================================================== */

/* ---- DOM要素宣言 ---- */
const lgCords = document.querySelectorAll(".loginPlayer"); // ログインの列

/* ---- 変数・定数宣言 ---- */
const GST = "ゲスト"; // 一覧の先頭に出す表示名
const GSV = "guest"; // サーバ側のゲスト名（一覧に入っていても落とす）

// 名前の一覧を取る先。相対パスなので、/CosmoParty/MemberCon から開けば
// /CosmoParty/LoginCon に当たる。置き場所が変わってもここ1か所で済む
const LGURL = "LoginCon";
// 認証できたPに持たせる印。LoginCon はまだトークンを発行しないので、
// 「ゲストではない」ことだけを表す。発行するようになったらその値に差し替える
// （gamepadAPI 側は tok が null の人をゲスト扱いにする）
const TOK = "session";

// [ボタン番号, 入れる文字]。↑→↓← は方角の頭文字（DBjob.md）
const PWK = [
  [12, "N"], // ↑
  [15, "E"], // →
  [13, "S"], // ↓
  [14, "W"], // ←
  [0, "A"],
  [1, "B"],
  [2, "X"],
  [3, "Y"],
];
const UP = 12; // ↑（一覧のカーソル移動）
const DW = 13; // ↓（一覧のカーソル移動）
const DEC = 0; // A（一覧の決定）
const OKB = 9; // START（パスワードの決定）
const NGB = 8; // BACK（1字削除 / やり直し）。VIEW / SELECT / SHARE とも刻印される
const PMIN = 6; // パスワードの最小文字数（DBjob.md）
const PMAX = 20; // パスワードの最大文字数（DBjob.md）

let nmL = null; // サーバから取れた名前の一覧（null = 取れていない → ゲストだけ）
let nmP = null; // 取得中の Promise（rdy() で返す）

const lgSt = []; // lgSt[p] = Pの進み具合 { st, cur, nam, pw, err }

/* ==========================================================
   ■ 初期化
   ========================================================== */

/* ----------------------------------------------------------
   load(): 名前の一覧をサーバから取る（このファイルの読み込み時に1回）
   ・期待する形は、名前だけの JSON 配列。例: ["TAKUTO", "OGINO"]
   ・guest はこちらが先頭に足すので、入っていても落とす
   ・取れなければゲストだけで進める。仮の名前は出さない
     （出すと、居ないはずの人が選べてしまい、認証で必ず失敗する）
   ・0件のときも知らせる。LoginCon は「登録が無い」ときも「DBが読めなかった」
     ときも空の配列を返すので、画面側ではどちらか分からない
   ---------------------------------------------------------- */
function load() {
  nmP = (async () => {
    try {
      const r = await fetch(LGURL, { headers: { Accept: "application/json" } });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);

      const d = await r.json();
      if (!Array.isArray(d)) throw new Error("JSONが配列ではありません");

      nmL = d.filter((v) => typeof v === "string" && v !== "" && v !== GSV);

      if (nmL.length === 0) {
        NT.notice("登録済みのユーザーがいません。\nゲストで進んでください。");
      }
    } catch (e) {
      nmL = null; // ゲストだけで進める
      window.console.log("ユーザー一覧の取得に失敗", e);
      NT.notice("ユーザー一覧を取得できませんでした。\nゲストで進んでください。");
    }
  })();
  return nmP;
}
load();

/* ==========================================================
   ■ 共通機能
   ========================================================== */

/* ----------------------------------------------------------
   lEl(p, k): P（0始まり）のログイン列の中の要素を返す
   k は "Name"（名前の select） / "PW" / "Hint"。例: lEl(0, "Name") → #login1Name
   ---------------------------------------------------------- */
function lEl(p, k) {
  return document.getElementById(`login${p + 1}${k}`);
}

/* ----------------------------------------------------------
   nSt(): 1Pぶんの進み具合を、最初の状態で作る
   ---------------------------------------------------------- */
function nSt() {
  return { st: "name", cur: 0, nam: "", pw: "", err: "" };
}

/* ----------------------------------------------------------
   nams(): 一覧に出す名前の配列。先頭は必ずゲスト
   ・一覧が取れていなければゲストだけになる（1件の一覧として成り立つ）
   ---------------------------------------------------------- */
function nams() {
  return [GST, ...(nmL || [])];
}

/* ----------------------------------------------------------
   mkOpt(sel): select の中身（option）を作り直す
   ・名前はサーブレット由来なので、innerHTML は使わず textContent で入れる
   ---------------------------------------------------------- */
function mkOpt(sel) {
  sel.textContent = ""; // 前の option を消す
  nams().forEach((v) => {
    const o = document.createElement("option");
    o.textContent = v;
    sel.appendChild(o);
  });
}

/* ----------------------------------------------------------
   slt(p): Pのコントローラのスロット番号。つながっていなければ -1
   gamepadAPI の dn() はスロット番号で聞くので、ここで変換する
   ---------------------------------------------------------- */
function slt(p) {
  const g = GP.pad(p);
  return g ? g.index : -1;
}

/* ==========================================================
   ■ 表示機能
   ========================================================== */

/* ----------------------------------------------------------
   drwL(p): Pのログイン列を、今の進み具合に合わせて描き直す
   ・状態が変わったときだけ呼ぶ（毎フレームは呼ばない）
   ・カーソルの位置は select の選択行（selectedIndex）で表す。
     s.cur は決定後も動かさないので、どの状態でも選んだ行が色付いたままになる
   ---------------------------------------------------------- */
function drwL(p) {
  const s = lgSt[p];
  const nm = lEl(p, "Name");
  const pw = lEl(p, "PW");
  const hn = lEl(p, "Hint");
  if (!s || !nm || !pw || !hn) return; // そのPの列がHTMLに無ければ何もしない

  nm.selectedIndex = s.cur; // カーソル = 選択行
  nm.classList.toggle("lock", s.st !== "name"); // 名前が決まった後は暗くする

  if (s.st === "name") {
    pw.value = "";
    hn.textContent = "↑↓で選択 / Aで決定";
  } else if (s.st === "pw") {
    pw.value = s.pw; // type="password" なので ● で表示される
    hn.textContent =
      s.err || `方向+ABXYで入力（${s.pw.length}字）/ START決定 / BACK削除`;
  } else if (s.st === "wait") {
    pw.value = "";
    hn.textContent = "確認中…";
  } else {
    pw.value = "";
    hn.textContent = "ログイン完了（BACKでやり直し）";
  }
}

/* ==========================================================
   ■ 認証機能
   ========================================================== */

/* ----------------------------------------------------------
   auth(nam, pw): サーバに名前とパスワードを送って照合する
   ・返すのは { ok, name, col, err } の形にそろえる
       ok   … 照合できたか
       name … サーバが返した名前（表示のゆれを避けるため、こちらを使う）
       col  … players.color（登録した人は 1〜10）。数でなければ 0
              （＝ゲストと同じ黒。gamepadAPI が範囲の外を 0 に落とす）
       err  … 画面に出す1行（ok が false のときだけ中身がある）
   ・通信そのものが失敗した場合も ok:false にして、理由を err に入れる
     （例外を投げないので、呼ぶ側は分岐を1つで済ませられる）
   ・パスワードは引数で受け取るだけ。この関数の外には残さない
   ---------------------------------------------------------- */
async function auth(nam, pw) {
  try {
    const r = await fetch(LGURL, {
      method: "POST",
      headers: {
        // form 形式。サーブレットの getParameter で読める形
        "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
        Accept: "application/json",
      },
      body: new URLSearchParams({ name: nam, password: pw }),
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);

    const d = await r.json();
    if (d && d.ok === true) {
      return {
        ok: true,
        name: typeof d.name === "string" ? d.name : nam,
        col: Number.isInteger(d.color) ? d.color : 0,
      };
    }
    // サーバが理由をくれていればそれを出す（どちらが違うかは返ってこない）
    return { ok: false, err: (d && d.msg) || "ログインできませんでした" };
  } catch (e) {
    window.console.log("ログインの通信に失敗", e);
    return { ok: false, err: "サーバに繋がりませんでした" };
  }
}

/* ==========================================================
   ■ 操作機能（Pごと）
   ========================================================== */

/* ----------------------------------------------------------
   keyN(p, i, s): 名前を選んでいるときの操作
   ---------------------------------------------------------- */
function keyN(p, i, s) {
  const all = nams();
  let mv = false;

  if (GP.dn(i, UP)) {
    s.cur = (s.cur - 1 + all.length) % all.length; // 上端から下端へ回る
    mv = true;
  }
  if (GP.dn(i, DW)) {
    s.cur = (s.cur + 1) % all.length; // 下端から上端へ回る
    mv = true;
  }

  if (GP.dn(i, DEC)) {
    s.nam = all[s.cur];
    if (s.cur === 0) {
      GP.lout(p); // ゲストは認証なし（name=guest, tok=null）
      s.st = "done";
    } else {
      s.pw = ""; // パスワード入力へ
      s.err = "";
      s.st = "pw";
    }
    mv = true;
  }

  if (mv) drwL(p);
}

/* ----------------------------------------------------------
   keyP(p, i, s): パスワードを入れているときの操作
   ---------------------------------------------------------- */
function keyP(p, i, s) {
  let mv = false;

  // 8文字種の入力（上限まで）
  PWK.forEach(([b, ch]) => {
    if (!GP.dn(i, b)) return;
    if (s.pw.length >= PMAX) {
      s.err = `${PMAX}文字までです`;
    } else {
      s.pw += ch;
      s.err = "";
    }
    mv = true;
  });

  if (GP.dn(i, NGB)) {
    if (s.pw.length > 0) {
      s.pw = s.pw.slice(0, -1); // 1字削除
      s.err = "";
    } else {
      s.st = "name"; // 空のときは名前選びに戻る
    }
    mv = true;
  }

  if (GP.dn(i, OKB)) {
    if (s.pw.length < PMIN) {
      s.err = `${PMIN}文字以上です`;
    } else {
      send(p, s); // サーバに送って、返事が来たら続きを進める
    }
    mv = true;
  }

  if (mv) drwL(p);
}

/* ----------------------------------------------------------
   send(p, s): パスワードをサーバに送り、返事で状態を進める
   ・待っている間は st = "wait"。stp() がそのPの入力を飛ばすので、
     返事待ちの間に押した分で勝手に進むことがない
   ・パスワードはローカル変数に移して、すぐ s から消す（画面にも残さない）
   ・返事が来たときに、その列がまだ同じものか確かめる。
     人数選択に戻る（opn で作り直す）と進み具合の入れ物が別になるので、
     古い返事が新しい列に紛れ込まないようにする
   ---------------------------------------------------------- */
function send(p, s) {
  const nam = s.nam;
  const pw = s.pw;

  s.pw = ""; // パスワードは残さない
  s.err = "";
  s.st = "wait";

  auth(nam, pw).then((r) => {
    if (lgSt[p] !== s) return; // もう別の列になっている（やり直し・人数変更）

    if (r.ok) {
      GP.lgin(p, r.name, TOK, r.col); // 結果だけ gamepadAPI に預ける
      s.nam = r.name; // サーバが返した名前に合わせる
      s.err = "";
      s.st = "done";
    } else {
      s.err = r.err; // 理由を出して、パスワードの入力に戻す
      s.st = "pw";
    }
    drwL(p);
  });
}

/* ----------------------------------------------------------
   keyD(p, i): ログイン済みのときの操作（やり直しだけ）
   ※ 進み具合は作り直すだけなので、s は受け取らない
   ---------------------------------------------------------- */
function keyD(p, i) {
  if (!GP.dn(i, NGB)) return;
  GP.lout(p); // ゲストに戻す
  lgSt[p] = nSt();
  drwL(p);
}

/* ==========================================================
   ■ 進行機能（使う側から呼ぶ）
   ========================================================== */

/* ----------------------------------------------------------
   rdy(): 名前の一覧の取得を待つ Promise を返す
   ・ログインに入る前に await しておけば、ゲストだけの一覧が一瞬見えて
     その後で名前が増える、という見え方を防げる
   ---------------------------------------------------------- */
function rdy() {
  return nmP;
}

/* ----------------------------------------------------------
   opn(n): ログインを始める。n人分の列だけ出して、最初から選び直させる
   ・名前の一覧（option）は、ここで列ごとに作る
   ---------------------------------------------------------- */
function opn(n) {
  for (let p = 0; p < GP.MAX; p++) {
    lgSt[p] = nSt();
    if (lgCords[p]) lgCords[p].style.display = p < n ? "" : "none";

    const nm = lEl(p, "Name");
    if (nm) mkOpt(nm); // 列ごとに同じ内容を入れる（各自が別の行を選べるように）

    drwL(p);
  }
}

/* ----------------------------------------------------------
   stp(n): 毎フレームの操作受け付け。n は参加人数
   つながっていないPと、サーバの返事を待っているPは飛ばす
   ---------------------------------------------------------- */
function stp(n) {
  for (let p = 0; p < n; p++) {
    const i = slt(p);
    if (i < 0) continue; // 切断中

    const s = lgSt[p];
    if (!s) continue;
    if (s.st === "wait") continue; // サーバの返事待ち。押しても何もしない

    if (s.st === "name") keyN(p, i, s);
    else if (s.st === "pw") keyP(p, i, s);
    else keyD(p, i);
  }
}

/* ----------------------------------------------------------
   fin(n): n人全員がログイン（またはゲスト確定）を終えたか
   ---------------------------------------------------------- */
function fin(n) {
  for (let p = 0; p < n; p++) {
    if (!lgSt[p] || lgSt[p].st !== "done") return false;
  }
  return true;
}

/* ==========================================================
   ■ 公開する関数（export したものだけ外から使える）
   lgSt / nmL / nmP などの内部の状態と、定数は export しない。
   外から書き換えるものではないので公開しない
   ========================================================== */
export { rdy, opn, stp, fin };
