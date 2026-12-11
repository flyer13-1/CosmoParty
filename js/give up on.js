const message = document.getElementById("message");
const result = document.getElementById("result");
const obstacle = document.getElementById("obstacle");
const gameArea = document.getElementById("gameArea");

const realImages = [
    "img/隕石.png"
];

const fakeImages = [
    "img/hello.png",
    "img/hello2.png",
    "img/tuki.png",
];
const players = [
    document.getElementById("p1"),
    document.getElementById("p2"),
    document.getElementById("p3"),
    document.getElementById("p4")
];

const chars = document.querySelectorAll(".char");

const idleImg = "img/sozai.png";
const attackImg = "img/sozai2.png";

const keys = {
    a: 0,
    s: 1,
    d: 2,
    f: 3
};

let gameStarted = false;
let scores = [0, 0, 0, 0];
let flying = [false, false, false, false];
let reactionTimes = [];

let currentReal = false;
let realMeteorCount = 0;

let obstacleActive = false;
let meteorStartTime = 0;

let moveAnimation = null;
let nextRoundTimer = null;

let roundFinished = false;
let obstacleId = 0;

function resetPlayers() {
    players.forEach(player => {
        player.classList.remove("winner");
        player.classList.remove("loser");
        player.classList.remove("attack");
    });

    chars.forEach(char => {
        char.src = idleImg;
    });
}

function startGame() {

    clearTimeout(nextRoundTimer);
    cancelAnimationFrame(moveAnimation);

    gameStarted = true;

    scores = [0, 0, 0, 0];
    flying = [false, false, false, false];
    reactionTimes = [];

    realMeteorCount = 0;
    roundFinished = false;
    obstacleId = 0;

    resetPlayers();

    result.innerHTML = "";

    obstacle.style.display = "none";
    obstacle.style.left = "-9999px";
    obstacle.style.top = "-9999px";

    message.textContent = "ゲーム開始！";

    nextRoundTimer = setTimeout(nextRound, 1000);
}

function updateScoreDisplay() {
    result.innerHTML =
        `1P:${scores[0]}点　
         2P:${scores[1]}点　
         3P:${scores[2]}点　
         4P:${scores[3]}点`;
}

function getFlyingCount() {

    let count = 0;

    for (let i = 0; i < flying.length; i++) {
        if (flying[i]) count++;
    }

    return count;
}

function nextRound() {

    if (!gameStarted) return;

    clearTimeout(nextRoundTimer);
    cancelAnimationFrame(moveAnimation);

    obstacle.style.display = "none";
    obstacle.style.left = "-9999px";
    obstacle.style.top = "-9999px";

    obstacle.classList.remove("destroy");

    reactionTimes = [];
    roundFinished = false;

    resetPlayers();

    const delay =
        1000 + Math.random() * 2000;

    nextRoundTimer =
        setTimeout(spawnMeteor, delay);
}

function spawnMeteor() {

    obstacleId++;
    const myId = obstacleId;

    clearTimeout(nextRoundTimer);
    cancelAnimationFrame(moveAnimation);

 currentReal = Math.random() < 0.4;

    obstacle.classList.remove("destroy");

   obstacle.style.display = "block";

    const fromLeft = Math.random() < 0.5;

    let x = fromLeft
        ? -120
        : gameArea.clientWidth + 120;

    const y = 75;

    const speed = fromLeft ? 15 : -15;

    obstacle.style.left = x + "px";
    obstacle.style.top = y + "px";

    obstacleActive = true;

    meteorStartTime = performance.now();

  message.textContent = "";

if (currentReal) {

    obstacle.src = "img/隕石.png";

    const alivePlayers =
        4 - getFlyingCount();

    if (alivePlayers <= 0) {

        obstacleActive = false;

        obstacle.style.display = "none";

        flying = [false, false, false, false];

        nextRoundTimer =
            setTimeout(nextRound, 1500);

        return;
    }

} else {

    obstacle.src =
        fakeImages[
            Math.floor(
                Math.random() * fakeImages.length
            )
        ];
}
    function move() {

        if (
            !obstacleActive ||
            roundFinished ||
            myId !== obstacleId
        ) {
            return;
        }

        x += speed;

        obstacle.style.left = x + "px";

        const obstacleWidth =
            obstacle.offsetWidth;

        if (
            speed > 0 &&
            x > gameArea.clientWidth + obstacleWidth
        ) {

            obstacleActive = false;

            cancelAnimationFrame(moveAnimation);

            obstacle.style.display = "none";
            obstacle.style.left = "-9999px";

            endMeteor();

            return;
        }

        if (
            speed < 0 &&
            x < -obstacleWidth
        ) {

            obstacleActive = false;

            cancelAnimationFrame(moveAnimation);

            obstacle.style.display = "none";
            obstacle.style.left = "-9999px";

            endMeteor();

            return;
        }

        moveAnimation =
            requestAnimationFrame(move);
    }

    move();
}

function endMeteor() {

    if (currentReal) {

        realMeteorCount++;

        reactionTimes.sort(
            (a, b) => a.time - b.time
        );

        const pointTable = [4, 3, 2, 1];

        reactionTimes.forEach((player, index) => {

            if (index < pointTable.length) {
                scores[player.id] += pointTable[index];
            }
        });

        updateScoreDisplay();

        flying = [false, false, false, false];

        if (realMeteorCount >= 3) {

            finishGame();
            return;
        }
    }

    nextRoundTimer =
        setTimeout(nextRound, 1500);
}

function finishGame() {

    clearTimeout(nextRoundTimer);
    cancelAnimationFrame(moveAnimation);

    gameStarted = false;

    const maxScore =
        Math.max(...scores);

    const winners = [];

    scores.forEach((score, index) => {

        if (score === maxScore) {
            winners.push(index + 1);
        }
    });

    obstacle.style.display = "none";
if (winners.length === 1) {

    message.textContent =
        `${winners[0]}P 優勝！`;

} else {

    message.textContent =
        `${winners.join("P・")}P 同点優勝！`;
}

result.innerHTML =
    `最終得点<br>
    1P:${scores[0]}点　
    2P:${scores[1]}点　
    3P:${scores[2]}点　
    4P:${scores[3]}点`;
}

document.addEventListener("keydown", (e) => {

    if (e.repeat) return;

    const key =
        e.key.toLowerCase();

    if (e.code === "Space") {

        if (!gameStarted) {
            startGame();
        }

        return;
    }

    if (!(key in keys)) return;

    if (!gameStarted) return;

    if (!obstacleActive) return;

    const playerIndex = keys[key];

    if (currentReal) {

        if (roundFinished) return;

        if (flying[playerIndex]) return;

        const alreadyPressed =
            reactionTimes.find(
                p => p.id === playerIndex
            );

        if (alreadyPressed) return;

        const reactionTime =
            Math.floor(
                performance.now() -
                meteorStartTime
            );

        reactionTimes.push({
            id: playerIndex,
            time: reactionTime
        });

        chars[playerIndex].src =
            attackImg;

        players[playerIndex]
            .classList.add("winner");

        players[playerIndex]
            .classList.add("attack");

        const alivePlayers =
            4 - getFlyingCount();

        if (
            reactionTimes.length >=
            alivePlayers
        ) {

            roundFinished = true;

            obstacleActive = false;

            cancelAnimationFrame(moveAnimation);

            obstacle.classList.add("destroy");

            message.textContent =
                "隕石破壊！";

            setTimeout(() => {

                obstacleActive = false;

                cancelAnimationFrame(moveAnimation);

                obstacle.style.display = "none";
                obstacle.style.left = "-9999px";
                obstacle.style.top = "-9999px";

                obstacle.classList.remove("destroy");

                obstacleId++;

                endMeteor();

            }, 300);
        }

    } else {

        if (flying[playerIndex]) return;

        flying[playerIndex] = true;

        players[playerIndex]
            .classList.add("loser");

      message.textContent =
    `${playerIndex + 1}P フライング！`;
    }
});