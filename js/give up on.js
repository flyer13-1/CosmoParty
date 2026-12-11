const message = document.getElementById("message");
const result = document.getElementById("result");
const obstacle = document.getElementById("obstacle");
const gameArea = document.getElementById("gameArea");

const players = [
 document.getElementById("p1"),
 document.getElementById("p2"),
 document.getElementById("p3"),
 document.getElementById("p4")
];

const chars =
 document.querySelectorAll(".char");

const realImages = [
 "img/隕石.png"
];

const fakeImages = [
 "img/hello.png",
 "img/hello2.png",
 "img/tuki.png"
];

const idleImg =
 "img/sozai.png";

const attackImg =
 "img/sozai2.png";

const keys = {
 a: 0,
 s: 1,
 d: 2,
 f: 3
};

let gameStarted = false;

let totalTimes = [0, 0, 0, 0];

let locked = [
 false,
 false,
 false,
 false
];

let reactionTimes = [];

let currentReal = false;
let realMeteorCount = 0;

let obstacleActive = false;
let roundFinished = false;

let meteorStartTime = 0;

let animationId = null;
let nextRoundTimer = null;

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

function updateResult() {

 result.innerHTML =
 `1P:${(totalTimes[0] / 1000).toFixed(3)}秒　
 2P:${(totalTimes[1] / 1000).toFixed(3)}秒　
 3P:${(totalTimes[2] / 1000).toFixed(3)}秒　
 4P:${(totalTimes[3] / 1000).toFixed(3)}秒`;
}

function startGame() {

 clearTimeout(nextRoundTimer);
 cancelAnimationFrame(animationId);

 totalTimes = [0, 0, 0, 0];

 locked = [
  false,
  false,
  false,
  false
 ];

 reactionTimes = [];

 currentReal = false;
 realMeteorCount = 0;

 obstacleActive = false;
 roundFinished = false;

 gameStarted = true;

 resetPlayers();

 updateResult();

 message.textContent =
 "ゲーム開始！";

 nextRound();
}

function nextRound() {

 if (!gameStarted) return;

 resetPlayers();

 reactionTimes = [];

 roundFinished = false;

 obstacle.style.display =
  "none";

 obstacle.classList.remove(
  "destroy"
 );

 clearTimeout(nextRoundTimer);

 nextRoundTimer =
  setTimeout(
   spawnMeteor,
   1000 + Math.random() * 2000
  );
}

function spawnMeteor() {

 if (!gameStarted) return;
 if (obstacleActive) return;

 locked = [
  false,
  false,
  false,
  false
 ];

 obstacleActive = true;

 currentReal =
  Math.random() < 0.4;

 obstacle.src =
  currentReal
   ? realImages[0]
   : fakeImages[
      Math.floor(
       Math.random() *
       fakeImages.length
      )
     ];

 const fromLeft =
  Math.random() < 0.5;

 let x =
  fromLeft
   ? -120
   : gameArea.clientWidth + 120;

 const speed =
  fromLeft
   ? 15
   : -15;

 obstacle.style.display =
  "block";

 obstacle.style.top = "75px";

 meteorStartTime =
  performance.now();

 message.textContent = "";

 function move() {

  if (
   !obstacleActive ||
   roundFinished
  ) {
   return;
  }

  x += speed;

  obstacle.style.left =
   x + "px";

  const width =
   obstacle.offsetWidth;
if (
 (speed > 0 &&
  x > gameArea.clientWidth + width)
 ||
 (speed < 0 &&
  x < -width)
){

 obstacleActive = false;

 obstacle.style.display = "none";

 if(currentReal){

  const visibleTime =
   performance.now() -
   meteorStartTime;

  // 押していない人だけ加算
  for(let i = 0; i < 4; i++){

   const pressed =
    reactionTimes.find(
     p => p.id === i
    );

   if(!pressed){

    totalTimes[i] +=
     Math.floor(visibleTime);

   }
  }

  updateResult();

  message.textContent =
   "隕石を取り逃した！";
 }

 endRound();

 return;
}

  

  animationId =
   requestAnimationFrame(move);
 }

 move();
}function endRound() {

 if (currentReal) {

  realMeteorCount++;

  reactionTimes.forEach(player => {

   totalTimes[player.id] +=
    Math.floor(player.time);

  });

  updateResult();

  if (realMeteorCount >= 3) {

   finishGame();
   return;
  }
 }

 clearTimeout(nextRoundTimer);

 nextRoundTimer =
  setTimeout(
   nextRound,
   1500
  );
}

function finishGame() {

 gameStarted = false;

 clearTimeout(nextRoundTimer);

 cancelAnimationFrame(
  animationId
 );

 obstacle.style.display =
  "none";

 const minTime =
  Math.min(...totalTimes);

 const winners = [];

 totalTimes.forEach(
  (time, index) => {

   if (time === minTime) {

    winners.push(
     index + 1
    );

   }
  }
 );

 if (winners.length === 1) {

  message.textContent =
   `${winners[0]}P 優勝！`;

 } else {

  message.textContent =
   `${winners.join("P・")}P 同点優勝！`;

 }

const ranking = [
 { player: 1, time: totalTimes[0] },
 { player: 2, time: totalTimes[1] },
 { player: 3, time: totalTimes[2] },
 { player: 4, time: totalTimes[3] }
];

ranking.sort((a, b) => a.time - b.time);

message.textContent =
 `優勝：${ranking[0].player}P`;

result.innerHTML =
 `最終順位<br><br>

 1位：${ranking[0].player}P　
 ${ (ranking[0].time / 1000).toFixed(3) }秒<br>

 2位：${ranking[1].player}P　
 ${ (ranking[1].time / 1000).toFixed(3) }秒<br>

 3位：${ranking[2].player}P　
 ${ (ranking[2].time / 1000).toFixed(3) }秒<br>

 4位：${ranking[3].player}P　
 ${ (ranking[3].time / 1000).toFixed(3) }秒`;
}

document.addEventListener(
 "keydown",
 e => {

  if (e.repeat) return;

  if (e.code === "Space") {

   if (!gameStarted) {
    startGame();
   }

   return;
  }

  const key =
   e.key.toLowerCase();

  if (!(key in keys))
   return;

  if (!gameStarted)
   return;

  const player =
   keys[key];

  // 同じ物体で再入力禁止
  if (locked[player])
   return;

  // 何も出ていない時
  if (!obstacleActive) {

   locked[player] = true;

   totalTimes[player] += 1000;

   updateResult();

   players[player]
    .classList.add("loser");

   message.textContent =
    `${player + 1}P フライング！（+1000ms）`;

   return;
  }

  // 本物
  if (currentReal) {

   const alreadyPressed =
    reactionTimes.find(
     p => p.id === player
    );

   if (alreadyPressed)
    return;

   locked[player] = true;

   reactionTimes.push({
    id: player,
    time:
     performance.now() -
     meteorStartTime
   });

   chars[player].src =
    attackImg;

   players[player]
    .classList.add("winner");

   players[player]
    .classList.add("attack");

   if (
    reactionTimes.length === 4
   ) {

    roundFinished = true;

    cancelAnimationFrame(
     animationId
    );

    obstacle.classList.add(
     "destroy"
    );

    message.textContent =
     "隕石破壊！";

    setTimeout(() => {

     obstacle.classList.remove(
      "destroy"
     );

     obstacle.style.display =
      "none";

     obstacleActive = false;

     endRound();

    }, 300);
   }

  }
  // 偽物
  else {

   locked[player] = true;

   totalTimes[player] += 1000;

   updateResult();

   players[player]
    .classList.add("loser");

   message.textContent =
    `${player + 1}P フライング！（+1000ms）`;
  }
 }
);
// 初期表示
updateResult();
