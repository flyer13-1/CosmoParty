<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8"%>
<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>二者択一</title>

<link rel="stylesheet"
      href="${pageContext.request.contextPath}/css/GLuck.css">

<%-- ほかのゲーム画面と同じく ES Module で読む（gamepadAPI を import するため）。
     type="module" が無いと import の行で止まる --%>
<script defer type="module"
        src="${pageContext.request.contextPath}/js/GLuck.js"></script>
</head>

<body>

<%--
  ・人数は人数選択の画面で決めた値を使う（この画面では選ばせない）
  ・Pのアバターは GLuck.js が人数ぶん作る
  ・data-image-path … 画像フォルダのURL。モジュールからは contextPath が
                      読めないので属性で渡している
  ・data-game       … このゲームの game.id。終了時にリザルトへ送り、
                      score.game_id に入る（GLuckCon が game テーブルから引いた値）
--%>
<div class="gameArea" id="game"
     data-image-path="${pageContext.request.contextPath}/img/"
     data-game="${gameId}">

    <!-- Aエリア（上半分） -->
    <div id="areaA" class="areaA">
        <div class="areaLetter">A</div>
    </div>

    <!-- Bエリア（下半分） -->
    <div id="areaB" class="areaB">
        <div class="areaLetter">B</div>
    </div>

    <!-- ラウンド -->
    <div id="roundLabel">ROUND 1</div>

    <!-- 残り時間 -->
    <div id="timer">5</div>

    <!-- 判定の文 -->
    <div id="resultText"></div>

    <!-- Pの丸はここに作る -->
    <div id="players"></div>

    <!-- 操作説明 -->
    <div id="controlGuide">
        自分のコントローラの 十字キー / 左スティックで移動<br>
        時間切れで SAFE だった側にいた人だけが生き残り
    </div>

</div>

</body>
</html>
