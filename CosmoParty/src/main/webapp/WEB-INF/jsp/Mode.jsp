
<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<!DOCTYPE html>
<html lang="ja">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link rel="stylesheet"
      href="${pageContext.request.contextPath}/css/Mode.css?v=2">
    <title>ゲームモード選択</title>
</head>
<body>

<main class="mode-container">

    <h1>ゲームモード選択</h1>

    <!-- POSTでModeConへ送信 -->
    <form action="${pageContext.request.contextPath}/ModeCon"
          method="post"
          id="modeForm">

        <input type="hidden" name="mode" id="modeValue" value="choice">
        <input type="hidden" name="difficulty" id="difficultyValue" value="easy">

        <section class="mode-area">

            <!-- 個々で遊ぶ -->
            <button type="button"
                    class="mode-card selected"
                    id="choiceButton">

                <span class="mode-icon choice-icon">☰</span>
                <span class="mode-name">選択</span>
                <span class="mode-description">個々で遊ぶ</span>

            </button>

            <!-- ランダム -->
            <button type="button"
                    class="mode-card"
                    id="randomButton">

                <span class="mode-icon random-icon">？</span>
                <span class="mode-name">ランダム</span>
                <span class="mode-description">通しで計5ゲーム</span>

            </button>

        </section>

        <!-- ランダム選択時だけ表示 -->
        <section id="difficultyArea" class="difficulty-area hidden">

            <p class="difficulty-title">難易度（5ゲーム共通）</p>

            <div class="difficulty-buttons">

                <button type="button"
                        class="difficulty-button selected"
                        data-value="easy">
                    easy
                </button>

                <button type="button"
                        class="difficulty-button"
                        data-value="normal">
                    normal
                </button>

                <button type="button"
                        class="difficulty-button"
                        data-value="hard">
                    hard
                </button>

            </div>

        </section>

        <!-- 画面下部 -->
        <div class="footer-buttons">

            <a href="${pageContext.request.contextPath}/MemberCom"
               class="footer-button back-button">
                戻る
            </a>

            <button type="submit" class="footer-button next-button">
                次へ
            </button>

        </div>

    </form>

</main>

<script>
    const choiceButton = document.getElementById("choiceButton");
    const randomButton = document.getElementById("randomButton");

    const difficultyArea = document.getElementById("difficultyArea");

    const modeValue = document.getElementById("modeValue");
    const difficultyValue = document.getElementById("difficultyValue");

    const difficultyButtons =
        document.querySelectorAll(".difficulty-button");

    // 個々で遊ぶを選択
    choiceButton.addEventListener("click", function () {

        choiceButton.classList.add("selected");
        randomButton.classList.remove("selected");

        // 難易度を非表示
        difficultyArea.classList.add("hidden");

        // モードを保存
        modeValue.value = "choice";

    });

    // ランダムを選択
    randomButton.addEventListener("click", function () {

        randomButton.classList.add("selected");
        choiceButton.classList.remove("selected");

        // 難易度を表示
        difficultyArea.classList.remove("hidden");

        // モードを保存
        modeValue.value = "random";

    });

    // 難易度を選択
    difficultyButtons.forEach(button => {

        button.addEventListener("click", function () {

            difficultyButtons.forEach(btn => {
                btn.classList.remove("selected");
            });

            this.classList.add("selected");

            // 選択した難易度を保存
            difficultyValue.value = this.dataset.value;

        });

    });

    // 送信前の確認
    document.getElementById("modeForm").addEventListener("submit", function(e) {

        if (modeValue.value === "random" && !difficultyValue.value) {
            e.preventDefault();
            alert("難易度を選択してください。");
        }

    });
</script>

</body>
</html>
