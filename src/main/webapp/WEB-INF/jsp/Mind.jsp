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
        <script type="module" src="${pageContext.request.contextPath}/js/gamepadAPI.js"></script>
        <script type="module" src="${pageContext.request.contextPath}/js/Mind.js"></script>
    </head>

    <body>

        <div id="game">
            <div id="meter">
                <div id="fuel"></div>
                <div id="mask">？？？</div>
            </div>
            <div id="hose"></div>
            <img src="${pageContext.request.contextPath}/img/character1 .png" id="player">
        </div>

        <div id="info">
            <p>燃料: <span id="fuelValue">0.0</span>L</p>
            <p>Aボタン長押しで給油</p>
        </div>
        <p>現在のターン：<span id="turn">1P</span></p>
        <div id="controls">
            1P:Aボタン<br>
            2P:Aキー<br>
            3P:Sキー<br>
            4P:Dキー
        </div>
        <div id="log">ログ：ゲーム開始</div>

    </body>

    </html>