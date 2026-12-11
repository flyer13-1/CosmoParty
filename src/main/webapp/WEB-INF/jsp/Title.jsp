<%-- 文字コードをUTF-8にする --%>
    <%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
        <!DOCTYPE html>
        <html lang="ja">

        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <%-- (contextPath=/CosmoParty) --%>
                <link rel="stylesheet" href="${pageContext.request.contextPath}/css/Title.css">
                <title>Cosmo Party</title>
        </head>

        <body>
            <div id="message">
                <h1 id="title">Cosmo PartyⅡ</h1>

                <p id="start">ボタンを押してください</p>
            </div>
            <div id="menu">
                <a href="${pageContext.request.contextPath}/MemberCom">
                    <button id="ゲームスタート">モード選択</button>
                </a>
                <a href="${pageContext.request.contextPath}/SignUp">
                    <button id="ユーザ登録">ユーザー登録</button>
                </a>
                <a href="${pageContext.request.contextPath}/ScoreCon">
                    <button id="スコア">スコア</button>
                </a>
                <a href="${pageContext.request.contextPath}/SetCon">
                    <button id="設定">設定</button>
                </a>


                <button type="button" id="終了" onclick="window.close()">終了</button>
            </div>
            <script>
                // 何かキーを押したら、タイトルを動かしてメニューを表示する
                document.addEventListener("keydown", function () {
                    document.getElementById("start").style.display = "none";
                    document.getElementById("title").style.transform = "translateX(-200px) rotate(365deg)";
                    document.getElementById("menu").style.display = "block";
                });

                function closeWindow() {
                    window.close();
                }
            </script>
        </body>

        </html>