import * as GP from "./gamepadAPI.js";
import * as NT from "./notice.js";
// タンクが爆発したときの音。音のファイル名は sound.js が持っているので、
// ここでは呼び名（SE）だけ知っていればよい。
// ※ sound.js は読み込むとBGMも鳴らし始めるので、この画面のJSPは
//   body に data-bgm="off" を付けて断っている（ゲームの音を邪魔しないため）
import * as SD from "./sound.js";

// ここにあった GP.setTar(4); は消した。
// setTar() は選択人数を sessionStorage に保存するので、この画面を一度
// 開くとタブを閉じるまで他の画面も全部「4人」になってしまっていた。
// 人数を決めるのは人数選択の画面（Member.js）だけにする。
// この画面は下の GP.getTar() で選ばれた人数を読むので、1〜4人で動く。

const fuelBar = document.getElementById("fuel");
const fuelValue = document.getElementById("fuelValue");
const mask = document.getElementById("mask");
const player = document.getElementById("player");
const hose = document.getElementById("hose");
const log = document.getElementById("log");

// このゲームの game.id（JSPが data-game で渡す）。
// 送る先は ResultCon。点は無いのでDBには残らず、ランダムモードの通しで
// 「どのゲームが出たか」をサーバに伝えるためだけに使う
const GAME = document.getElementById("game").dataset.game || "";

// タンクが爆発したときの効果音の呼び名（sound.js の SRC）
const SE = "explode";

// 「現在のターン」の行は画面から外した（誰の番かはアバターとログで分かる）。
// 戻すときは Mind.jsp に <span id="turn"> を置いて、
// ここと who() を使っている3か所で textContent を入れ直す

let fuel = 0;

let currentPlayer = 0;
let prevPressing = false;

// 今押されているキーの名前。1つでも入っていれば「押している」とみなす
// （Pごとにキーを割り当てていたのをやめた。下の「入力」を参照）
let keys = new Set();

let gameOver = false;

let alive = Array(GP.getTar()).fill(true);

let eliminatedPlayers = [];

const events = [
    { name: "給油暴走", value: 5 },
    { name: "ホース異常", value: 10 },
    { name: "タンク損傷", value: 15 }
];

// ==========================
// 入力
// ==========================
//
// 順番に1人ずつ給油するゲームなので、押せるのは「今のターンの人」だけ。
// しかも、その人に割り当てられた台でしか押せない（本番の形）。
//   今のターンの人の台 … A / B / X / Y のどれか（押している間）
//   ほかの台・キーボード … 何を押しても通らない
// 台の割り当ては人数選択（Member.js）で決めたもので、gamepadAPI が持っている。
//
// 1P＝コントローラ / 2P＝A / 3P＝S / 4P＝D という固定はしない
// （コントローラが無いと1Pが押せず、キーも1人1つしか無かったため）

// コントローラで「押している」とみなすボタン（A / B / X / Y）
const ATK = [0, 1, 2, 3];

// キーボードを使えるようにするか。
// 本番はコントローラだけなので false。
// true にすると「台が割り当てられていない人だけ」キーボードで押せる
// （コントローラが手元に無いときの動作確認用）
const KBD = false;

document.addEventListener("keydown", (e) => {
    keys.add(e.code);
});

document.addEventListener("keyup", (e) => {
    keys.delete(e.code);
});

// 画面から目を離した隙に離されたキーは keyup が来ないので、戻ったら全部消す
// （押しっぱなし扱いのまま進んでしまうのを防ぐ）
window.addEventListener("blur", () => {
    keys.clear();
});

// idx 番のコントローラで A / B / X / Y のどれかを押しているか
function padHold(idx) {

    for (const b of ATK) {
        if (GP.hold(idx, b)) return true;
    }

    return false;
}

// 今のターンの人（p）が押しているか。
// ・見るのはその人の台だけ。ほかの人の台で押しても通らない
// ・その人の台がつながっていなければ、誰も押せない（KBD が true のときだけ
//   キーボードで代われる）
function pushed(p) {

    const g = GP.pad(p);

    if (g) {
        return padHold(g.index);
    }

    return KBD && keys.size > 0;
}

// ==========================
// 表示用の名前
// ==========================

// 「1P：SORA」の形にする。ログインしていなければ名前は guest。
// 名前はブラウザ側（gamepadAPI）が持っているので、そこから引く
function who(p) {
    return `${p + 1}P：${GP.pl(p).name}`;
}

// ==========================
// アバターの絵
// ==========================

// 今のターンの人のアバターを出す。
// どの色がどの画像かは gamepadAPI が持っている（GP.ava）。ゲスト（未ログイン）
// や範囲の外の値は黒に落ちるので、誰のターンでも必ず絵が出る。
// 対応表の置き場所は doc/README.md の「アバターカラー対応表」
function face(p) {

    const url = contextPath + "/img/" + GP.ava(p);

    player.alt = who(p);

    // 同じ絵なら何もしない（毎フレーム呼ばれても読み直さないように）
    if (player.getAttribute("src") === url) return;

    player.setAttribute("src", url);
}

// ==========================
// 次プレイヤー
// ==========================

function nextPlayer() {

    const maxPlayers = GP.getTar();

    do {

        currentPlayer++;

        if (currentPlayer >= maxPlayers) {
            currentPlayer = 0;
        }

    } while (!alive[currentPlayer]);

    log.textContent = `${who(currentPlayer)} のターン`;
}

// ==========================
// 勝利判定
// ==========================

function checkWinner() {
    const survivors = alive.filter(v => v).length;

    if (survivors <= 1) {
        const winner = alive.findIndex(v => v);

        gameOver = true;
        keys.clear();
        prevPressing = false;

        player.classList.remove("refuel");
        hose.classList.remove("filling");

        // 1位は最後に生き残ったプレイヤー
        const rankings = [winner + 1];

        // 脱落順を逆にして2位・3位・4位とする
        rankings.push(...eliminatedPlayers.slice().reverse());

        // Servletへ順位を送信
        sendRanking(rankings);

        return true;
    }

    return false;
}

function sendRanking(rankings) {
    const form = document.createElement("form");

    form.method = "POST";
    // リザルトの入口は ResultCon 1本（連打など他のゲームも同じ所へ送る）
    form.action = contextPath + "/ResultCon";

    rankings.forEach((playerNumber, index) => {
        const input = document.createElement("input");

        input.type = "hidden";
        input.name = "rank" + (index + 1);
        input.value = playerNumber;

        form.appendChild(input);
    });

    // 名前とアバターの色も送る（P番号ごと）。
    // 誰がログインしているか・何色を選んだかはブラウザ側（gamepadAPI）しか
    // 持っていないので、リザルトで「1P：名前」とアバター画像を出すために渡す。
    // 未ログインは name=guest / col=0（黒のアバター）。
    // このゲームは点が無いので score は送らない（DBには残らない）
    for (let p = 0; p < GP.getTar(); p++) {
        form.appendChild(hide("name" + (p + 1), GP.pl(p).name));
        form.appendChild(hide("col" + (p + 1), GP.pl(p).col));
    }

    // このゲームの game.id（GMindCon が JSP の data-game に入れている）。
    // 点が無いのでDBには残らない（ResultCon は点が来たときだけ保存する）が、
    // ランダムモードの通しで「どのゲームが出たか」をサーバが知るために送る。
    // これが無いと心理戦だけ二度出ることがある（doc/randMode.md）
    if (GAME !== "") form.appendChild(hide("game", GAME));

    document.body.appendChild(form);
    form.submit();
}

// 送信用の hidden を1つ作る
function hide(nm, v) {
    const input = document.createElement("input");

    input.type = "hidden";
    input.name = nm;
    input.value = String(v);

    return input;
}

// ==========================
// メインループ
// ==========================

function gameLoop() {

    if (gameOver) {
        return;
    }

    GP.poll();

    face(currentPlayer); // 誰の番かは絵で出す

    // 今のターンの人が押しているか（その人の機器だけを見る）
    const pressing = pushed(currentPlayer);

    if (pressing) {

        fuel += 0.2;

        if (Math.random() < 0.003) {

            const ev =
                events[Math.floor(Math.random() * events.length)];

            fuel += ev.value;

            log.textContent =
                `⚠ ${ev.name} 発生！ +${ev.value}L`;
        }

        player.classList.add("refuel");
        hose.classList.add("filling");

        if (fuel >= 100) {

            // 画面を止めない通知で出す。
            // alert() はブラウザがJSごと止めるので、裏で回している
            // requestAnimationFrame のループが固まり、コントローラの
            // 入力を取りこぼす（notice.js はただ画面に重ねるだけ）
            NT.notice(`💥 ${who(currentPlayer)} の負け！`);

            log.textContent =
                `💥 ${who(currentPlayer)} が爆発！`;

            SD.play(SE);

            alive[currentPlayer] = false;

            // 脱落したプレイヤーを記録
            eliminatedPlayers.push(currentPlayer + 1);

            fuel = 0;

            mask.style.display = "none";
            fuelBar.style.display = "block";
            fuelBar.style.height = "0%";
            fuelValue.textContent = "0.0";

            player.classList.remove("refuel");
            hose.classList.remove("filling");

            // 押したままの扱いが残らないように消す
            // （残ると次の人が押す前に交代してしまう）
            keys.clear();

            prevPressing = false;

            if (checkWinner()) {
                return;
            }

            nextPlayer();

            requestAnimationFrame(gameLoop);
            return;
        }

    } else {

        player.classList.remove("refuel");
        hose.classList.remove("filling");
    }

    // ボタンを離したらターン交代
    if (prevPressing && !pressing) {

        nextPlayer();
    }

    prevPressing = pressing;

    // ==========================
    // メーター表示
    // ==========================

    if (fuel < 50) {

        mask.style.display = "none";
        fuelBar.style.display = "block";

        fuelBar.style.height = fuel + "%";

        fuelValue.textContent =
            fuel.toFixed(1);

    } else {

        mask.style.display = "flex";
        fuelBar.style.display = "none";

        fuelValue.textContent = "???";
    }

    requestAnimationFrame(gameLoop);
}

log.textContent = `${who(0)} のターン`;
face(0);

gameLoop();