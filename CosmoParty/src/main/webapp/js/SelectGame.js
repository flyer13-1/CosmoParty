
// ==========================
// ゲーム情報
// ==========================

const gameData = {
    RapidTap: {
        name: "連打",
        description: "制限時間内にボタンを連打して、誰が一番多く入力できるかを競うゲームです。"
    },

    Mind: {
        name: "心理戦",
        description: "プレイヤーが順番にロケットへ給油します。給油中にタンクが満タンになると、そのプレイヤーは脱落します。最後まで生き残ったプレイヤーが勝利するゲームです。"
    },

    Obstacle: {
        name: "障害物避け",
        description: "迫りくる障害物を避けながら、最後まで生き残ることを目指すゲームです。"
    },

    ChickenRace: {
        name: "チキンレース",
        description: "限界ギリギリを見極めながら、誰が最も良いタイミングで止められるかを競うゲームです。"
    },

    QuickDraw: {
        name: "早打ち勝負",
        description: "合図が出た瞬間に素早くボタンを押し、反応速度を競うゲームです。"
    },

    ChoiceGame: {
        name: "二者択一",
        description: "表示された2つの選択肢から一方を選び、勝敗を競うゲームです。"
    }
};

// ==========================
// HTML要素の取得
// ==========================

const popupOverlay = document.getElementById("popupOverlay");
const popupTitle = document.getElementById("popupTitle");
const gameDescription = document.getElementById("gameDescription");

const popupBack = document.getElementById("popupBack");
const difficultyButtons = document.querySelectorAll(".difficultyBtn");
const gameStart = document.getElementById("gameStart");

let selectedGame = "";
let selectedDifficulty = "";
let cursorIndex = 1;

// ボタンの順番
// 0: 戻る
// 1: EASY
// 2: NORMAL
// 3: HARD
// 4: ゲームスタート！

const popupButtons = [
    popupBack,
    difficultyButtons[0],
    difficultyButtons[1],
    difficultyButtons[2],
    gameStart
];

// ==========================
// ポップアップ表示
// ==========================

function openGamePopup(gameName) {

    selectedGame = gameName;
    selectedDifficulty = "";

    const data = gameData[gameName];

    if (!data) {
        return;
    }

    popupTitle.textContent = data.name;
    gameDescription.textContent = data.description;

    // 難易度の選択状態をリセット
    difficultyButtons.forEach(button => {
        button.classList.remove("chosen");
    });

    // ゲームスタートを押せない状態にする
    gameStart.disabled = true;

    // 初期カーソルはEASY
    cursorIndex = 1;

    updatePopupCursor();

    popupOverlay.classList.add("active");
}

// ==========================
// ポップアップを閉じる
// ==========================

function closeGamePopup() {
    popupOverlay.classList.remove("active");

    selectedGame = "";
    selectedDifficulty = "";
}

// ==========================
// カーソル表示
// ==========================

function updatePopupCursor() {

    popupButtons.forEach(button => {
        button.classList.remove("focused");
    });

    popupButtons[cursorIndex].classList.add("focused");
}

// ==========================
// 難易度選択
// ==========================

difficultyButtons.forEach((button, index) => {

    button.addEventListener("click", () => {

        selectedDifficulty = button.dataset.difficulty;

        difficultyButtons.forEach(btn => {
            btn.classList.remove("chosen");
        });

        button.classList.add("chosen");

        // 難易度選択後はゲームスタートへ
        cursorIndex = 4;

        gameStart.disabled = false;

        updatePopupCursor();
    });
});

// ==========================
// 戻るボタン
// ==========================

popupBack.addEventListener("click", () => {
    closeGamePopup();
});

// ==========================
// ゲームスタート
// ==========================

gameStart.addEventListener("click", () => {

    if (!selectedGame || !selectedDifficulty) {
        return;
    }

    // Servletへデータを送信
    const form = document.createElement("form");

    form.method = "POST";
    form.action = contextPath + "/StartGame";

    const gameInput = document.createElement("input");
    gameInput.type = "hidden";
    gameInput.name = "game";
    gameInput.value = selectedGame;

    const difficultyInput = document.createElement("input");
    difficultyInput.type = "hidden";
    difficultyInput.name = "difficulty";
    difficultyInput.value = selectedDifficulty;

    form.appendChild(gameInput);
    form.appendChild(difficultyInput);

    document.body.appendChild(form);
    form.submit();
});

// ==========================
// キーボード操作
// ==========================

document.addEventListener("keydown", (event) => {

    // ポップアップが開いていない場合は何もしない
    if (!popupOverlay.classList.contains("active")) {
        return;
    }

    // Enterキー
    if (event.key === "Enter") {
        event.preventDefault();

        const button = popupButtons[cursorIndex];

        if (!button.disabled) {
            button.click();
        }

        return;
    }

    // Escapeキーで閉じる
    if (event.key === "Escape") {
        event.preventDefault();
        closeGamePopup();
        return;
    }

    // 左キー
    if (event.key === "ArrowLeft") {
        event.preventDefault();

        cursorIndex--;

        if (cursorIndex < 0) {
            cursorIndex = 4;
        }

        updatePopupCursor();
    }

    // 右キー
    if (event.key === "ArrowRight") {
        event.preventDefault();

        cursorIndex++;

        if (cursorIndex > 4) {
            cursorIndex = 0;
        }

        updatePopupCursor();
    }
});

// ==========================
// ゲーム選択画面の戻る
// ==========================

function goBack() {
    history.back();
}
