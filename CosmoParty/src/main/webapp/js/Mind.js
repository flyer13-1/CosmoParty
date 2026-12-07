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

let key2 = false;
let key3 = false;
let key4 = false;

let gameOver = false;

let alive = Array(GP.getTar()).fill(true);

let eliminatedPlayers = [];

const events = [
    { name: "給油暴走", value: 5 },
    { name: "ホース異常", value: 10 },
    { name: "タンク損傷", value: 15 }
];

// ==========================
// キーボード入力
// ==========================

document.addEventListener("keydown", (e) => {

    if (e.code === "KeyA") key2 = true;
    if (e.code === "KeyS") key3 = true;
    if (e.code === "KeyD") key4 = true;

});

document.addEventListener("keyup", (e) => {

    if (e.code === "KeyA") key2 = false;
    if (e.code === "KeyS") key3 = false;
    if (e.code === "KeyD") key4 = false;

});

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

    turn.textContent = `${currentPlayer + 1}P`;
    log.textContent = `${currentPlayer + 1}Pのターン`;
}

// ==========================
// 勝利判定
// ==========================

function checkWinner() {
    const survivors = alive.filter(v => v).length;

    if (survivors <= 1) {
        const winner = alive.findIndex(v => v);

        gameOver = true;
        key2 = false;
        key3 = false;
        key4 = false;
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

    document.body.appendChild(form);
    form.submit();
}

// ==========================
// メインループ
// ==========================

function gameLoop() {

    if (gameOver) {
        return;
    }

    GP.poll();

    turn.textContent = `${currentPlayer + 1}P`;

    let pressing = false;

    switch (currentPlayer) {

        case 0:
            pressing = GP.hold(0, 0);
            break;

        case 1:
            pressing = key2;
            break;

        case 2:
            pressing = key3;
            break;

        case 3:
            pressing = key4;
            break;
    }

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
                `💥 ${currentPlayer + 1}P が爆発！`;

            alert(`💥 ${currentPlayer + 1}P の負け！`);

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

turn.textContent = "1P";
log.textContent = "1Pのターン";

gameLoop();