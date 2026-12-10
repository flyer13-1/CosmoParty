<%@ page language="java" contentType="text/html; charset=UTF-8"
pageEncoding="UTF-8"%>

<!DOCTYPE html>
<html>
  <head>
    <meta charset="UTF-8" />
    <title>ゲーム抽選</title>

    <link
      rel="stylesheet"
      href="${pageContext.request.contextPath}/css/Rand.css"
    />
    <%-- ボタンの色味は全画面共通。画面のCSSより後ろで読むこと --%>
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/button.css">
    <script src="${pageContext.request.contextPath}/js/Rand.js"></script>
  </head>
  <body>
    <div class="container">
      <h1 id="lotteryTitle">ゲーム抽選中...</h1>

      <div id="remainCount"></div>

      <div class="gameArea">
        <div id="game0" class="gameCard">連打</div>

        <div id="game1" class="gameCard">心理戦</div>

        <div id="game2" class="gameCard">障害物避け</div>

        <div id="game3" class="gameCard">チキンレース</div>

        <div id="game4" class="gameCard">早打ち勝負</div>

        <div id="game5" class="gameCard">二者択一</div>
      </div>

      <div id="resultArea"></div>
    </div>
  </body>
</html>
