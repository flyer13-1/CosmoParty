"use strict";

import * as GP from "./gamepadAPI.js";

/* ===================================== */
/* ゲーム設定 */
/* ===================================== */

// テスト用30秒。本番は5秒に変更
const ROUND_TIME = 30;

// 判定結果表示時間
const RESULT_TIME = 2500;

// 優勝表示時間
const FINISH_TIME = 20000;

// 移動速度
const MOVE_SPEED = 0.18;

// スティックの遊び
const DEAD_ZONE = 0.18;

/* ===================================== */
/* プレイヤー情報 */
/* ===================================== */

const players = [
    {
        id: "p1",
        name: "1P",
        x: 0.25,
        y: 0.25,
        area: "A",
        alive: true
    },
    {
        id: "p2",
        name: "2P",
        x: 0.65,
        y: 0.75,
        area: "B",
        alive: true
    },
    {
        id: "p3",
        name: "3P",
        x: 0.25,
        y: 0.25,
        area: "A",
        alive: false
    },
    {
        id: "p4",
        name: "4P",
        x: 0.65,
        y: 0.75,
        area: "B",
        alive: false
    }
];

/* ===================================== */
/* ゲーム状態 */
/* ===================================== */

let round = 1;
let remain = ROUND_TIME;

let canMove = false;
let gameFinished = false;

let countdownTimer = null;
let controllerLoopStarted = false;

const pressedKeys = new Set();

const safeHistory = [];

let aCount = 0;
let bCount = 0;

/* ===================================== */
/* HTML要素 */
/* ===================================== */

const timerElement =
    document.getElementById("timer");

const roundElement =
    document.getElementById("roundLabel");

const resultElement =
    document.getElementById("resultText");

const areaAElement =
    document.getElementById("areaA");

const areaBElement =
    document.getElementById("areaB");

/* ===================================== */
/* 初期化 */
/* ===================================== */

function initializeGame() {

    players.forEach((player, index) => {

        const element =
            document.getElementById(player.id);

        if (!element) {
            return;
        }

        if (!player.alive) {
            element.style.display = "none";
            return;
        }

        updatePlayerPosition(index);
    });

    startRound();
    startControllerLoop();
}

/* ===================================== */
/* ラウンド開始 */
/* ===================================== */

function startRound() {

    if (gameFinished) {
        return;
    }

    canMove = true;
    remain = ROUND_TIME;

    timerElement.textContent = remain;
    roundElement.textContent = "ROUND " + round;
    resultElement.textContent = "";

    areaAElement.classList.remove(
        "areaSafe",
        "areaDanger"
    );

    areaBElement.classList.remove(
        "areaSafe",
        "areaDanger"
    );

    players.forEach(player => {

        if (!player.alive) {
            return;
        }

        const element =
            document.getElementById(player.id);

        if (element) {
            element.classList.remove(
                "safePlayer",
                "out"
            );
        }
    });

    if (countdownTimer !== null) {
        clearInterval(countdownTimer);
    }

    countdownTimer = setInterval(() => {

        remain--;
        timerElement.textContent = remain;

        if (remain <= 0) {

            clearInterval(countdownTimer);
            countdownTimer = null;

            judgeRound();
        }

    }, 1000);
}

/* ===================================== */
/* コントローラー・キーボード監視 */
/* ===================================== */

function startControllerLoop() {

    if (controllerLoopStarted) {
        return;
    }

    controllerLoopStarted = true;

    let lastTime = performance.now();
    let lastConnectionState = null;

    function controllerLoop(now) {

        const deltaTime = Math.min(
            (now - lastTime) / 1000,
            0.05
        );

        lastTime = now;

        /*
         * gamepadAPI.jsの仕様に合わせて
         * 1フレームに1回だけpollする
         */
        GP.poll();

        const pad = GP.pad(0);

        /*
         * 接続状態が変わったときだけログ表示
         */
        const connected = pad !== null;

        if (connected !== lastConnectionState) {

            console.log(
                "1Pコントローラー接続:",
                connected
            );

            if (pad) {
                console.log(
                    "コントローラー名:",
                    pad.id
                );

                console.log(
                    "axes:",
                    Array.from(pad.axes)
                );
            }

            lastConnectionState = connected;
        }

        /* ========================= */
        /* 1P コントローラー */
        /* ========================= */

        if (
            canMove &&
            players[0].alive &&
            pad
        ) {

            /*
             * 一般的なコントローラーでは
             * axes[0] = 左スティック左右
             * axes[1] = 左スティック上下
             */

            const axisX =
                Number(pad.axes[0] ?? 0);

            const axisY =
                Number(pad.axes[1] ?? 0);

            movePlayerSmooth(
                0,
                axisX,
                axisY,
                deltaTime
            );
        }

        /* ========================= */
        /* 2P キーボード */
        /* ========================= */

        if (
            canMove &&
            players[1].alive
        ) {

            let directionX = 0;
            let directionY = 0;

            if (pressedKeys.has("a")) {
                directionX -= 1;
            }

            if (pressedKeys.has("d")) {
                directionX += 1;
            }

            if (pressedKeys.has("w")) {
                directionY -= 1;
            }

            if (pressedKeys.has("s")) {
                directionY += 1;
            }

            movePlayerSmooth(
                1,
                directionX,
                directionY,
                deltaTime
            );
        }

        if (!gameFinished) {
            requestAnimationFrame(controllerLoop);
        }
    }

    requestAnimationFrame(controllerLoop);
}

/* ===================================== */
/* キーボード入力 */
/* ===================================== */

window.addEventListener("keydown", event => {

    const key = event.key.toLowerCase();

    if (!["w", "a", "s", "d"].includes(key)) {
        return;
    }

    event.preventDefault();

    pressedKeys.add(key);
});

window.addEventListener("keyup", event => {

    const key = event.key.toLowerCase();

    if (!["w", "a", "s", "d"].includes(key)) {
        return;
    }

    event.preventDefault();

    pressedKeys.delete(key);
});

window.addEventListener("blur", () => {
    pressedKeys.clear();
});

/* ===================================== */
/* プレイヤー移動 */
/* ===================================== */

function movePlayerSmooth(
    index,
    directionX,
    directionY,
    deltaTime
) {

    if (!canMove) {
        return;
    }

    const player = players[index];

    if (!player || !player.alive) {
        return;
    }

    /*
     * 不正な入力を防ぐ
     */
    if (
        !Number.isFinite(directionX) ||
        !Number.isFinite(directionY)
    ) {
        return;
    }

    /*
     * スティックの遊び
     */
    if (Math.abs(directionX) < DEAD_ZONE) {
        directionX = 0;
    }

    if (Math.abs(directionY) < DEAD_ZONE) {
        directionY = 0;
    }

    /*
     * 斜め移動が速くなりすぎないようにする
     */
    const length = Math.hypot(
        directionX,
        directionY
    );

    if (length > 1) {
        directionX /= length;
        directionY /= length;
    }

    /*
     * 座標更新
     */
    player.x +=
        directionX * MOVE_SPEED * deltaTime;

    player.y +=
        directionY * MOVE_SPEED * deltaTime;

    /*
     * 画面外への移動を防止
     */
    player.x = Math.max(
        0.05,
        Math.min(0.95, player.x)
    );

    player.y = Math.max(
        0.08,
        Math.min(0.92, player.y)
    );

    /*
     * A/B判定
     */
    player.area =
        player.y < 0.5 ? "A" : "B";

    updatePlayerPosition(index);
}

/* ===================================== */
/* プレイヤー位置表示 */
/* ===================================== */

function updatePlayerPosition(index) {

    const player = players[index];

    const element =
        document.getElementById(player.id);

    if (!element) {
        return;
    }

    element.style.left =
        (player.x * 100) + "%";

    element.style.top =
        (player.y * 100) + "%";

    element.style.transform =
        "translate(-50%, -50%)";
}

/* ===================================== */
/* SAFEエリア決定 */
/* ===================================== */

function chooseSafeArea() {

    const aliveAreas = [
        ...new Set(
            players
                .filter(player => player.alive)
                .map(player => player.area)
        )
    ];

    if (aliveAreas.length === 0) {
        return null;
    }

    let safeArea;

    /*
     * 片側にしか生存者がいない場合は
     * 全滅防止のため、その側をSAFEにする
     */
    if (aliveAreas.length === 1) {

        safeArea = aliveAreas[0];

    } else {

        /*
         * SAFEの偏りを軽減
         */
        if (aCount - bCount >= 2) {

            safeArea = "B";

        } else if (bCount - aCount >= 2) {

            safeArea = "A";

        } else {

            const length = safeHistory.length;

            if (
                length >= 2 &&
                safeHistory[length - 1] ===
                safeHistory[length - 2]
            ) {

                safeArea =
                    safeHistory[length - 1] === "A"
                    ? "B"
                    : "A";

            } else {

                safeArea =
                    Math.random() < 0.5
                    ? "A"
                    : "B";
            }
        }
    }

    safeHistory.push(safeArea);

    if (safeHistory.length > 2) {
        safeHistory.shift();
    }

    if (safeArea === "A") {
        aCount++;
    } else {
        bCount++;
    }

    console.log("SAFE:", safeArea);

    return safeArea;
}

/* ===================================== */
/* ラウンド判定 */
/* ===================================== */

function judgeRound() {

    canMove = false;

    const safeArea = chooseSafeArea();

    if (safeArea === null) {
        finishGame();
        return;
    }

    if (safeArea === "A") {

        areaAElement.classList.add("areaSafe");
        areaBElement.classList.add("areaDanger");

    } else {

        areaBElement.classList.add("areaSafe");
        areaAElement.classList.add("areaDanger");
    }

    players.forEach(player => {

        if (!player.alive) {
            return;
        }

        const element =
            document.getElementById(player.id);

        if (player.area === safeArea) {

            element?.classList.add("safePlayer");

        } else {

            player.alive = false;

            explodePlayer(player);
        }
    });

    const aliveCount =
        players.filter(player => player.alive).length;

    resultElement.innerHTML =
        "SAFE : " + safeArea +
        "<br>残り " + aliveCount + "人";

    setTimeout(nextRound, RESULT_TIME);
}

/* ===================================== */
/* 爆発処理 */
/* ===================================== */

function explodePlayer(player) {

    const element =
        document.getElementById(player.id);

    if (!element) {
        return;
    }

    element.classList.add("out");

    const rect =
        element.getBoundingClientRect();

    const explosion =
        document.createElement("div");

    explosion.className = "explosion";

    explosion.style.left =
        (rect.left + rect.width / 2) + "px";

    explosion.style.top =
        (rect.top + rect.height / 2) + "px";

    document.body.appendChild(explosion);

    setTimeout(() => {
        element.style.display = "none";
    }, 500);

    setTimeout(() => {
        explosion.remove();
    }, 1000);
}

/* ===================================== */
/* 次ラウンド */
/* ===================================== */

function nextRound() {

    const alivePlayers =
        players.filter(player => player.alive);

    if (alivePlayers.length <= 1) {
        finishGame();
        return;
    }

    round++;
    startRound();
}

/* ===================================== */
/* ゲーム終了 */
/* ===================================== */

function finishGame() {

    if (gameFinished) {
        return;
    }

    gameFinished = true;
    canMove = false;

    pressedKeys.clear();

    if (countdownTimer !== null) {
        clearInterval(countdownTimer);
        countdownTimer = null;
    }

    const winner =
        players.find(player => player.alive);

    timerElement.textContent = "終了";

    if (winner) {

        const winnerElement =
            document.getElementById(winner.id);

        winnerElement?.classList.add("winner");

        resultElement.innerHTML =
            winner.name + "<br>優勝！";

    } else {

        resultElement.textContent = "生存者なし";
    }

    setTimeout(() => {

        const mode =
            sessionStorage.getItem("gameMode");

        if (mode === "random") {
            location.href = "Rand";
        } else {
            location.href = "SelectGame";
        }

    }, FINISH_TIME);
}

/* ===================================== */
/* 起動 */
/* ===================================== */

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        initializeGame
    );

} else {

    initializeGame();
}