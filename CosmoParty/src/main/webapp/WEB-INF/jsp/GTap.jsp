<%-- 文字コードをUTF-8にする。
     この1行が無いと JSP のファイルが別の文字コードとして読まれ、
     日本語がすべて壊れる（href の「連打.css」まで化ける）--%>
<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<!DOCTYPE html>
<html lang="ja">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>隕石破壊ゲーム</title>

    <%-- CSSとimgは contextPath から絶対で指す。
         相対のままだと、別のURLから開いたときに外れる --%>
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/GTap.css?v=2">
    <script defer type="module" src="${pageContext.request.contextPath}/js/GTap.js"></script>
    <%-- gamepadAPI.js / notice.js は GTap.js が import する --%>
</head>

<body>
    <%--
      ・遊び方と終了後の送信は js/GTap.js（この画面に script を直接書かない）
      ・人数は人数選択で決めた値を gamepadAPI から取る。各Pが自分の
        コントローラのAボタンで同じ隕石を叩き、最後の一撃を入れた人に1点
      ・#plist の中身（Pごとの破壊数）は GTap.js が人数ぶん作る
      ・「連打！！」ボタンはコントローラが無いとき用（1Pの攻撃になる）
    --%>

    <h1>隕石破壊ゲーム</h1>

    <div class="info">
        <div>破壊数（合計）：<span id="score">0</span></div>
        <div>残り時間：<span id="time">30</span>秒</div>
    </div>

    <!-- Pごとの破壊数。中身は GTap.js が作る -->
    <div id="plist" class="plist"></div>

    <div class="gameArea">
        <img src="${pageContext.request.contextPath}/img/隕石.png" id="meteor" alt="隕石">
    </div>

    <div class="hp-box">
        <div id="hpBar" class="hp-bar"></div>
    </div>

    <p>隕石HP：<span id="hpText"></span></p>

    <button type="button" id="attackButton">
        連打！！
    </button>

    <p id="message"></p>

</body>

</html>
