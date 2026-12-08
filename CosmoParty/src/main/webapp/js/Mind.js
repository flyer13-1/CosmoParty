import * as GP from "./gamepadAPI.js";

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
const turn = document.getElementById("turn");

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
// 順番に1人ずつ給油するゲームなので、誰がどの機器で押すかを決めていない。
// 「今のターンの人が押している」とだけ分かればよい。
//   キーボード … どのキーでもよい（押している間）
//   コントローラ … どの台でも A / B / X / Y のどれか（押している間）
// 以前は 1P＝コントローラ / 2P＝A / 3P＝S / 4P＝D と固定だったので、
// コントローラが無いと1Pが押せず、キーも1人1つしか無かった。

// コントローラで「押している」とみなすボタン（A / B / X / Y）
const ATK = [0, 1, 2, 3];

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

// どれかのコントローラで A / B / X / Y を押しているか
function padHold() {

    for (let p = 0; p < GP.getTar(); p++) {

        const g = GP.pad(p);
        if (!g) continue;

        for (const b of ATK) {
            if (GP.hold(g.index, b)) return true;
        }
    }

    return false;
}

// 今、誰かが押しているか（キーボードでもコントローラでもよい）
function pushed() {
    return keys.size > 0 || padHold();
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

    turn.textContent = who(currentPlayer);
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
    // 未ログインは name=guest / col=0（色なし）。
    // このゲームは点が無いので score と game は送らない（DBには残らない）
    for (let p = 0; p < GP.getTar(); p++) {
        form.appendChild(hide("name" + (p + 1), GP.pl(p).name));
        form.appendChild(hide("col" + (p + 1), GP.pl(p).col));
    }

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

    turn.textContent = who(currentPlayer);

    // 今のターンの人が押しているか。どの機器で押しても同じ扱い
    const pressing = pushed();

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

            log.textContent =
                `💥 ${who(currentPlayer)} が爆発！`;

            alert(`💥 ${who(currentPlayer)} の負け！`);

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

            // alert を出している間の keyup は拾えないので、押したままの扱いが
            // 残らないように消す（残ると次の人が押す前に交代してしまう）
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

turn.textContent = who(0);
log.textContent = `${who(0)} のターン`;

gameLoop();