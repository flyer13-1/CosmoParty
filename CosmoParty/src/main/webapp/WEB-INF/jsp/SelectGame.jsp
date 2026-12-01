<%@ page language="java" contentType="text/html; charset=UTF-8"
    pageEncoding="UTF-8"%>
<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<title>ゲーム選択</title>
 
<link rel="stylesheet"
    href="${pageContext.request.contextPath}/css/SelectGame.css">
 
<script
    src="${pageContext.request.contextPath}/js/SelectGame.js"></script>
 
</head>
<body>
 
<div class="container">
 
    <div class="titleArea">
 
 
        <h1>ゲーム選択</h1>
 
    </div>
 
    <div class="line"></div>
 
    <div class="gameArea">
 
        <button class="gameBtn selected"
            onclick="moveGame('RapidTap')">
 
         
            <div class="gameName">連打</div>
 
        </button>
 
 
        <button class="gameBtn"
            onclick="location.href='${pageContext.request.contextPath}/GMindCon'">
 
         
            <div class="gameName">心理戦</div>
 
        </button>
 
 
        <button class="gameBtn"
            onclick="moveGame('Obstacle')">
 
 
            <div class="gameName">障害物避け</div>
 
        </button>
 
 
        <button class="gameBtn"
            onclick="moveGame('ChickenRace')">
 
           
            <div class="gameName">チキンレース</div>
 
        </button>
 
 
        <button class="gameBtn"
            onclick="moveGame('QuickDraw')">
 
           
            <div class="gameName">早打ち勝負</div>
 
        </button>
 
 
        <button class="gameBtn"
            onclick="moveGame('ChoiceGame')">
 
           
            <div class="gameName">二者択一</div>
 
        </button>
 
    </div>
 
</div>
 
<button class="backBtn"
        onclick="goBack()">
    戻る
</button>
 
</body>
</html>