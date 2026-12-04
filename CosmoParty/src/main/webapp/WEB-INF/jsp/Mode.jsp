<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8"%>

<!DOCTYPE html>
<html lang="ja">

<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">

<title>ゲームモード選択</title>

<link rel="stylesheet" href="${pageContext.request.contextPath}/css/Mode.css?v=3">
<script defer type="module" src="${pageContext.request.contextPath}/js/Mode.js"></script>
<!-- baseMove.js / gamepadAPI.js / notice.js は Mode.js が import する -->
</head>

<body>
	<!--
	  ・この画面は行き先を選ぶだけ。サーバへ送るものは無いので form は使わない
	      選択   → /SelectGame（難易度はゲームを選ぶ画面で決める）
	      ランダム → /RandCon  （難易度は抽選の画面で決める）
	  ・カードを選ぶと「次へ」のリンク先が変わる。入れ替えは Mode.js
	    （この画面に script を直接書かない。ほかの画面と同じ形にするため）
	  ・data-fwd      … baseMove.js がカーソルを回す項目（上から順）
	    data-fwd-back … Bボタンで押す項目
	-->
	<main class="mode-container">

		<h1>ゲームモード選択</h1>

		<section class="mode-area">

			<!-- 個々で遊ぶ -->
			<button type="button" class="mode-card selected" id="choiceButton"
				data-go="SelectGame" data-fwd>

				<span class="mode-icon choice-icon">☰</span>
				<span class="mode-name">選択</span>
				<span class="mode-description">個々で遊ぶ</span>

			</button>

			<!-- ランダム -->
			<button type="button" class="mode-card" id="randomButton"
				data-go="RandCon" data-fwd>

				<span class="mode-icon random-icon">？</span>
				<span class="mode-name">ランダム</span>
				<span class="mode-description">通しで計5ゲーム</span>

			</button>

		</section>

		<!-- 画面下部 -->
		<div class="footer-buttons">

			<a href="${pageContext.request.contextPath}/MemberCon" class="footer-button back-button"
				data-fwd data-fwd-back>
				戻る
			</a>

			<!-- href は選んだカードに合わせて Mode.js が入れ替える -->
			<a href="${pageContext.request.contextPath}/SelectGame" class="footer-button next-button"
				id="nextBtn" data-fwd>
				次へ
			</a>

		</div>

		<!-- 操作ガイド -->
		<p class="guide">
			↑↓ カーソル移動 / A 決定 / B 戻る<br>
			モードを選んで「次へ」
		</p>

	</main>
</body>

</html>
