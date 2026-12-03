<%@ page language="java" contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
    <!DOCTYPE html>
    <html lang="ja">

    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">

        <link rel="stylesheet" href="${pageContext.request.contextPath}/css/SelectGame.css">

        <script>
            const contextPath = "${pageContext.request.contextPath}";
        </script>
        <script defer src="${pageContext.request.contextPath}/js/SelectGame.js"></script>

        <title>ゲーム選択</title>
    </head>

    <body>

        <div class="container">

            <div class="titleArea">
                <h1>ゲーム選択</h1>
            </div>

            <div class="line"></div>

            <div class="gameArea">

                <button class="gameBtn" onclick="openGamePopup('RapidTap')">
                    <div class="gameName">連打</div>
                </button>

                <button class="gameBtn" onclick="openGamePopup('Mind')">
                    <div class="gameName">心理戦</div>
                </button>

                <button class="gameBtn" onclick="openGamePopup('Obstacle')">
                    <div class="gameName">障害物避け</div>
                </button>

                <button class="gameBtn" onclick="openGamePopup('ChickenRace')">
                    <div class="gameName">チキンレース</div>
                </button>

                <button class="gameBtn" onclick="openGamePopup('QuickDraw')">
                    <div class="gameName">早打ち勝負</div>
                </button>

                <button class="gameBtn" onclick="openGamePopup('ChoiceGame')">
                    <div class="gameName">二者択一</div>
                </button>

            </div>
        </div>

        <a href="${pageContext.request.contextPath}/ModeCon">
            <button class="backBtn">
                戻る
            </button>
        </a>


        <!-- 背景を暗くするオーバーレイ -->
        <div id="popupOverlay" class="popupOverlay">

            <!-- ポップアップ本体 -->
            <div class="popup">

                <h2 id="popupTitle">ゲーム名</h2>

                <!-- 説明・映像エリア -->
                <div class="popupContent">

                    <!-- プレイ映像表示予定エリア -->
                    <div class="movieArea">
                        <p>プレイ映像</p>
                        <span>※後から追加</span>
                    </div>

                    <!-- ゲーム説明 -->
                    <div class="descriptionArea">
                        <h3>ゲーム説明</h3>
                        <p id="gameDescription">
                            ゲームの説明文がここに表示されます。
                        </p>
                    </div>

                </div>

                <!-- 難易度・操作ボタン -->
                <div class="popupButtons">

                    <button id="popupBack" class="popupBtn">
                        戻る
                    </button>

                    <button class="popupBtn difficultyBtn focused" data-difficulty="EASY">
                        EASY
                    </button>

                    <button class="popupBtn difficultyBtn" data-difficulty="NORMAL">
                        NORMAL
                    </button>

                    <button class="popupBtn difficultyBtn" data-difficulty="HARD">
                        HARD
                    </button>

                    <button id="gameStart" class="popupBtn startBtn">
                        ゲームスタート！
                    </button>

                </div>

            </div>
        </div>

    </body>

    </html>