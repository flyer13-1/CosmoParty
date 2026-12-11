<%@ page language="java" contentType="text/html; charset=UTF-8"
    pageEncoding="UTF-8"%>

<!DOCTYPE html>
<html lang="ja">

<head>
<meta charset="UTF-8">
<meta name="viewport"
      content="width=device-width, initial-scale=1.0">

<title>二者択一</title>

<link rel="stylesheet"
      href="${pageContext.request.contextPath}/css/GLuck.css">

</head>

<body>

<div class="gameArea">

    <!-- Aエリア -->
    <div id="areaA" class="areaA">
        <div class="areaLetter">A</div>
    </div>

    <!-- Bエリア -->
    <div id="areaB" class="areaB">
        <div class="areaLetter">B</div>
    </div>

    <!-- ラウンド -->
    <div id="roundLabel">ROUND 1</div>

    <!-- タイマー -->
    <div id="timer">30</div>

    <!-- 結果 -->
    <div id="resultText"></div>

    <!-- 操作説明 -->
    <div id="controlGuide">
        1P：コントローラー ↑ / ↓<br>
        2P：キーボード W / S
    </div>

    <!-- プレイヤー -->
    <div id="p1" class="player blue">
        <span>1P</span>
    </div>

    <div id="p2" class="player green">
        <span>2P</span>
    </div>

    <div id="p3" class="player pink">
        <span>3P</span>
    </div>

    <div id="p4" class="player orange">
        <span>4P</span>
    </div>

</div>

<script type="module"
        src="${pageContext.request.contextPath}/js/GLuck.js">
</script>

</body>
</html>