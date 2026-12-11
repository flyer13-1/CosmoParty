const allGames = [

	
	//urlにゲームの.javaのファイル名を記入
	{
		name:"連打",
		url:"RapidTap"
	},

	{
		name:"心理戦",
		url:"MindBattle"
	},

	{
		name:"障害物避け",
		url:"Obstacle"
	},

	{
		name:"チキンレース",
		url:"ChickenRace"
	},

	{
		name:"早打ち勝負",
		url:"QuickDraw"
	},

	{
		name:"二者択一",
		url:"ChoiceGame"
	}
];

/* 初回のみ作成 */
if(!sessionStorage.getItem("remainingGames")){

	sessionStorage.setItem(
		"remainingGames",
		JSON.stringify(allGames)
	);
}

let remainingGames =
JSON.parse(
	sessionStorage.getItem("remainingGames")
);

/* 全ゲーム終了
   ・alert() は出さない。ブラウザがJSごと止めてしまうのと、
     押すまで画面が進まないため（ほかの画面も alert は使わない決まり）
   ・ここは本来「総合結果の画面」へ行くところ。その画面を作るまでは
     ゲーム選択へ戻す（doc/gameConf.md の「シリーズpoint」） */
if(remainingGames.length === 0){

	sessionStorage.removeItem(
		"remainingGames"
	);

	location.href = "SelectGame";
}

/* 残りゲーム数表示 */
document.getElementById(
	"remainCount"
).textContent =
"残りゲーム数 : "
+ remainingGames.length;

const cards =
document.querySelectorAll(".gameCard");

let count = 0;

const interval = setInterval(() => {

	cards.forEach(card => {
		card.classList.remove("active");
	});

	const randomIndex =
	Math.floor(
		Math.random()
		* remainingGames.length
	);

	const randomGame =
	remainingGames[randomIndex];

	const displayIndex =
	allGames.findIndex(
		game =>
		game.name === randomGame.name
	);

	document
	.getElementById(
		"game" + displayIndex
	)
	.classList.add("active");

	count++;

	if(count >= 30){

		clearInterval(interval);

		finishLottery();
	}

},150);

function finishLottery(){

	cards.forEach(card => {
		card.classList.remove("active");
	});

	const winnerIndex =
	Math.floor(
		Math.random()
		* remainingGames.length
	);

	const winner =
	remainingGames[winnerIndex];

	const displayIndex =
	allGames.findIndex(
		game =>
		game.name === winner.name
	);

	document
	.getElementById(
		"game" + displayIndex
	)
	.classList.add("active");

	document
	.getElementById(
		"lotteryTitle"
	)
	.textContent =
	"抽選終了！";

	document
	.getElementById(
		"resultArea"
	)
	.innerHTML =

	'<div class="resultTitle">' +
	'選ばれたゲーム' +
	'</div>' +

	'<div class="resultGame">' +
	winner.name +
	'</div>';

	/* 選ばれたゲーム削除 */
	remainingGames.splice(
		winnerIndex,
		1
	);

	sessionStorage.setItem(
		"remainingGames",
		JSON.stringify(
			remainingGames
		)
	);

	setTimeout(() => {

		location.href =
		winner.url;

	},5000);
}