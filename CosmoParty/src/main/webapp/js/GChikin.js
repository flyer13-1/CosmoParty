
"use strict";

// ========================================
// ゲーム設定
// ========================================

// 画像フォルダのパス
const IMAGE_PATH =
    document.getElementById("game").dataset.imagePath;
const MIN_APPROACH_TIME = 10000; // 最短10秒
const MAX_APPROACH_TIME = 15000; // 最長15秒

const SHOOT_COOLDOWN = 500;      // 振り向いてから発射まで0.5秒

const MAX_DISTANCE = 1000;       // 開始時の距離
const COLLISION_DISTANCE = 0;    // 衝突地点

let selectedPlayers = 4;
let players = [];
let animationId = null;
let gameStarted = false;
let gameFinished = false;

const startScreen = document.getElementById("startScreen");
const resultScreen = document.getElementById("resultScreen");
const gameArea = document.getElementById("gameArea");

const startButton = document.getElementById("startButton");
const retryButton = document.getElementById("retryButton");


// ========================================
// プレイヤー人数選択
// ========================================

const playerSelectButtons =
    document.querySelectorAll(".player-select button");

playerSelectButtons.forEach(button => {

    button.addEventListener("click", function () {

        playerSelectButtons.forEach(btn => {
            btn.classList.remove("selected");
        });

        this.classList.add("selected");

        selectedPlayers = Number(this.dataset.players);

    });

});


// ========================================
// ゲーム開始
// ========================================

startButton.addEventListener("click", startGame);

function startGame() {

    cancelAnimationFrame(animationId);

    gameStarted = true;
    gameFinished = false;

    players = [];
    gameArea.innerHTML = "";

    startScreen.classList.add("hidden");
    resultScreen.classList.add("hidden");

    // プレイヤー人数分の画面を生成
    for (let i = 0; i < selectedPlayers; i++) {

        const player = createPlayer(i + 1);

        players.push(player);

        gameArea.appendChild(player.screen);

    }

    // 全員のゲームを開始
    const now = performance.now();

    players.forEach(player => {

        player.startTime = now;

        // プレイヤーごとに10～15秒をランダムに設定
        player.approachTime =
            MIN_APPROACH_TIME +
            Math.random() * (MAX_APPROACH_TIME - MIN_APPROACH_TIME);

    });

    animationId = requestAnimationFrame(updateGame);

}


// ========================================
// プレイヤー画面生成
// ========================================


function createPlayer(playerNumber) {

    const screen = document.createElement("div");

    screen.className = "player-screen";

    screen.innerHTML = `

        <div class="player-info">

            <div class="player-name">
                PLAYER ${playerNumber}
            </div>

            <div class="player-status">
                METEOR APPROACHING
            </div>

            <div class="distance-text">
                DISTANCE : 1000 m
            </div>

        </div>

        <!-- 隕石 -->
        <div class="meteor">
            <div class="meteor-flame"></div>
        </div>

        <!-- 宇宙服キャラクター -->
        <div class="character">

            <!-- 正面画像 -->
            <img
                src="${IMAGE_PATH}cosmo_astronaut_front_v2.png"
                class="character-front"
                alt="宇宙飛行士 正面">

            <!-- 背面画像 -->
            <img
                src="${IMAGE_PATH}cosmo_astronaut_back_v2.png"
                class="character-back"
                alt="宇宙飛行士 背面">

            <!-- 光線銃 -->
            <div class="laser-gun"></div>

        </div>

        <!-- レーザー -->
        <div class="laser-beam"></div>

        <!-- 操作メッセージ -->
        <div class="cooldown-text"></div>

        <!-- 射撃ボタン -->
        <button type="button" class="shoot-button">
            TURN & FIRE !
        </button>

    `;

    const player = {

        number: playerNumber,

        screen: screen,

        meteor: screen.querySelector(".meteor"),

        character: screen.querySelector(".character"),

        laser: screen.querySelector(".laser-beam"),

        statusText: screen.querySelector(".player-status"),

        distanceText: screen.querySelector(".distance-text"),

        cooldownText: screen.querySelector(".cooldown-text"),

        shootButton: screen.querySelector(".shoot-button"),

        startTime: 0,

        approachTime: 0,

        progress: 0,

        status: "playing",

        score: null,

        shooting: false

    };

    // マウス操作
    player.shootButton.addEventListener("click", function () {

        shootMeteor(player);

    });

    return player;

}



// ========================================
// ゲーム進行
// ========================================

function updateGame(now) {

    if (!gameStarted || gameFinished) {
        return;
    }

    players.forEach(player => {

        if (player.status !== "playing") {
            return;
        }

        const elapsed = now - player.startTime;

        // 0～1の進行率
        player.progress = Math.min(
            elapsed / player.approachTime,
            1
        );

        // 隕石の位置と大きさを更新
        updateMeteor(player);

        // 距離を表示
        const remainingDistance =
            Math.max(0, Math.ceil(
                MAX_DISTANCE * (1 - player.progress)
            ));

        player.distanceText.textContent =
            "DISTANCE : " + remainingDistance + " m";

        // 隕石が到達したら衝突
        if (player.progress >= 1) {

            playerOut(player);

        }

    });

    // 全員の結果が確定したか確認
    if (players.every(player => player.status !== "playing")) {

        finishGame();
        return;

    }

    animationId = requestAnimationFrame(updateGame);

}


// ========================================
// 隕石の接近演出
// ========================================

function updateMeteor(player) {

    const progress = player.progress;

    // 隕石が近づくほど大きくする
    const minSize = 35;
    const maxSize = 240;

    const size =
        minSize + (maxSize - minSize) * progress;

    player.meteor.style.width = size + "px";
    player.meteor.style.height = size + "px";

    // 隕石が画面中央より下へ近づく演出
    const topPosition = 35 + progress * 13;

    player.meteor.style.top = topPosition + "%";

    // 接近するほど光を強くする
    const glow = 8 + progress * 35;

    player.meteor.style.boxShadow =
        `0 0 ${glow}px rgba(255, 110, 40, 0.9),
         inset -7px -8px 10px rgba(0, 0, 0, 0.5)`;

}


// ========================================
// 隕石を撃つ
// ========================================

function shootMeteor(player) {

    // ゲーム終了・既に撃った場合は無効
    if (!gameStarted ||
        player.status !== "playing" ||
        player.shooting) {

        return;

    }

    player.shooting = true;

    player.shootButton.disabled = true;

    // 振り向く
    player.character.classList.add("turning");

    player.cooldownText.textContent = "TURNING...";

    player.statusText.textContent = "AIMING...";

    // 0.5秒後に発射
    setTimeout(() => {

        // クールタイム中に衝突していた場合は失敗
        if (player.status !== "playing") {
            return;
        }

        player.character.classList.add("firing");

        player.cooldownText.textContent = "FIRE!!";

        player.statusText.textContent = "SHOT!!";

        // 光線を表示
        player.laser.classList.add("active");

        // 距離を計算
        const remainingDistance =
            Math.max(0, Math.ceil(
                MAX_DISTANCE * (1 - player.progress)
            ));

        // 隕石撃破
        player.status = "success";

        player.score = remainingDistance;

        player.statusText.textContent =
            "DESTROYED!";

        player.statusText.classList.add("success");

        player.distanceText.textContent =
            "撃破距離 : " + remainingDistance + " m";

        // ボタンの表示
        player.shootButton.textContent = "DESTROYED";
        player.shootButton.disabled = true;

        // 隕石を消す
        player.meteor.style.display = "none";

        // 爆発エフェクト
        createExplosion(player);

        // 光線を消す
        setTimeout(() => {

            player.laser.classList.remove("active");

        }, 300);

    }, SHOOT_COOLDOWN);

}


// ========================================
// 爆発エフェクト
// ========================================

function createExplosion(player) {

    const explosion = document.createElement("div");

    explosion.className = "explosion";

    player.screen.appendChild(explosion);

    setTimeout(() => {

        explosion.remove();

    }, 600);

}


// ========================================
// 隕石との衝突
// ========================================

function playerOut(player) {

    if (player.status !== "playing") {
        return;
    }

    player.status = "out";

    player.score = null;

    player.meteor.style.display = "none";

    player.statusText.textContent = "OUT!";

    player.statusText.classList.add("out");

    player.distanceText.textContent = "METEOR COLLISION";

    player.cooldownText.textContent = "";

    player.shootButton.textContent = "GAME OVER";

    player.shootButton.disabled = true;

    // キャラクターを消す
    player.character.style.opacity = "0";

    // 衝突エフェクト
    const effect = document.createElement("div");

    effect.className = "collision-effect";

    player.screen.appendChild(effect);

    setTimeout(() => {

        effect.remove();

    }, 700);

}


// ========================================
// 全員終了・結果表示
// ========================================

function finishGame() {

    gameFinished = true;

    gameStarted = false;

    cancelAnimationFrame(animationId);

    const resultList = document.getElementById("resultList");

    resultList.innerHTML = "";

    players.forEach(player => {

        const item = document.createElement("div");

        item.className = "result-item";

        if (player.status === "success") {

            item.textContent =
                "PLAYER " + player.number +
                "　撃破距離 : " + player.score + " m";

        } else {

            item.textContent =
                "PLAYER " + player.number + "　OUT";

        }

        resultList.appendChild(item);

    });

    resultScreen.classList.remove("hidden");

}


// ========================================
// リトライ
// ========================================

retryButton.addEventListener("click", function () {

    gameFinished = false;
    gameStarted = false;

    cancelAnimationFrame(animationId);

    resultScreen.classList.add("hidden");
    startScreen.classList.remove("hidden");

    gameArea.innerHTML = "";

    players = [];

});

// キーボード操作
document.addEventListener("keydown", function(event) {

    // キーを押しっぱなしにした場合の連続発射を防止
    if (event.repeat) return;

    let playerIndex = -1;

    switch (event.code) {
        case "Space":
            playerIndex = 0;
            event.preventDefault();
            break;

        case "KeyF":
            playerIndex = 1;
            break;

        case "KeyJ":
            playerIndex = 2;
            break;

        case "Enter":
            playerIndex = 3;
            event.preventDefault();
            break;
    }

    if (playerIndex !== -1) {
        shootByPlayerIndex(playerIndex);
    }
});

function shootByPlayerIndex(index) {

    // プレイヤーが存在するか確認
    if (!players[index]) return;

    // 既存の発射処理を呼び出す
    shootMeteor(players[index]);
}
