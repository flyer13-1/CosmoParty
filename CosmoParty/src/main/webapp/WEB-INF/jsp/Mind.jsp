<%@ page language="java" contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
    <!DOCTYPE html>
    <html lang="ja">

    <head>
        <meta charset="UTF-8">
        <title>Rocket Fuel</title>
        <script>
            const contextPath = "${pageContext.request.contextPath}";
        </script>
        <link rel="stylesheet" href="${pageContext.request.contextPath}/css/Mind.css">
        <%-- gamepadAPI.js は Mind.js が import するので、ここで読む必要はない
             （モジュールは同じURLなら1回しか動かないため、二重に書いても
               得は無く、読む順の勘違いのもとになる） --%>
        <script type="module" src="${pageContext.request.contextPath}/js/Mind.js"></script>
    </head>

    <body>

        <div id="game">
            <div id="meter">
                <div id="fuel"></div>
                <div id="mask">？？？</div>
            </div>
            <div id="hose"></div>
            <%-- character1.png は webapp/img に無い（takahashi のローカルにしか
                 無く、一度もコミットされていない）。届いたら img へ置けば出る。
                 それまでは alt の文字が代わりに出る --%>
            <img src="${pageContext.request.contextPath}/img/character1.png"
                id="player" alt="プレイヤー">
        </div>

        <div id="info">
            <p>燃料: <span id="fuelValue">0.0</span>L</p>
            <p>長押しで給油</p>
        </div>
        <p>現在のターン：<span id="turn">1P</span></p>
        <%-- Pごとのキーの割り当てはやめた。順番に1人ずつ給油するので、
             今のターンの人がどの機器で押しても同じ扱いにしている --%>
        <div id="controls">
            今のターンの人が押してください<br>
            コントローラ：A / B / X / Y のどれか<br>
            キーボード：どのキーでも
        </div>
        <div id="log">ログ：ゲーム開始</div>

    </body>

    </html>