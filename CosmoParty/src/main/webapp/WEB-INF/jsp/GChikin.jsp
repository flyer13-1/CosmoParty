
<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8"%>
<!DOCTYPE html>
<html lang="ja">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>チキンレース</title>

    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/GChikin.css">
<script src="${pageContext.request.contextPath}/js/GChikin.js" defer></script>

    
</head>

<body>

    <main id="game"
          data-image-path="${pageContext.request.contextPath}/img/">

        <!-- ゲームタイトル -->
        <header class="game-header">
            <h1>CHICKEN RACE</h1>
            <p>隕石が激突する前に撃ち落とせ！</p>
        </header>

        <!-- プレイヤー人数選択 -->
        <section id="startScreen" class="overlay">
            <div class="start-panel">
                <h2>PLAYER SELECT</h2>
                <p>プレイヤー人数を選択してください</p>

                <div class="player-select">
                    <button type="button" data-players="1">1 PLAYER</button>
                    <button type="button" data-players="2">2 PLAYERS</button>
                    <button type="button" data-players="3">3 PLAYERS</button>
                    <button type="button" data-players="4" class="selected">4 PLAYERS</button>
                </div>

                <button type="button" id="startButton" class="start-button">
                    GAME START
                </button>
            </div>
        </section>

        <!-- ゲーム画面 -->
        <section id="gameArea" class="game-area"></section>

        <!-- 結果画面 -->
        <section id="resultScreen" class="overlay hidden">
            <div class="result-panel">
                <h2>GAME RESULT</h2>
                <div id="resultList"></div>

                <button type="button" id="retryButton" class="start-button">
                    RETRY
                </button>
            </div>
        </section>

    </main>

</body>
</html>
