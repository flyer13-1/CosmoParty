import * as GP from "./gamepadAPI.js";

GP.setTar(4);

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

    const survivors =
        alive.filter(v => v).length;

    if (survivors <= 1) {

        const winner =
            alive.findIndex(v => v);

        gameOver = true;

        key2 = false;
        key3 = false;
        key4 = false;

        prevPressing = false;

        player.classList.remove("refuel");
        hose.classList.remove("filling");

        turn.textContent = `${winner + 1}P WIN!`;
        log.textContent = `🏆 ${winner + 1}P の勝利！`;

        alert(`🏆 ${winner + 1}P の勝利！`);

        return true;
    }

    return false;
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