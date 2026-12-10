<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8"%>
<%@ page import="java.util.ArrayList"%>
<%@ page import="Model.LvJb"%>

<%!
	// DBから来た文字をそのままHTMLに書かないための置き換え
	// （JSTLを入れていないので、Score.jsp と同じものをここでも持つ）
	private static String esc(String s) {
		if (s == null) {
			return "";
		}
		return s.replace("&", "&amp;")
		        .replace("<", "&lt;")
		        .replace(">", "&gt;")
		        .replace("\"", "&quot;");
	}
%>

<%
	// ModeCon が入れたもの。null は来ない（サーブレット側で空リストに直している）
	@SuppressWarnings("unchecked")
	ArrayList<LvJb> lvs = (ArrayList<LvJb>) request.getAttribute("lvs");
%>

<!DOCTYPE html>
<html lang="ja">

<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">

<title>ゲームモード選択</title>

<link rel="stylesheet" href="${pageContext.request.contextPath}/css/Mode.css?v=3">
<%-- ボタンの色味は全画面共通。画面のCSSより後ろで読むこと --%>
<link rel="stylesheet" href="${pageContext.request.contextPath}/css/button.css">
<script defer type="module" src="${pageContext.request.contextPath}/js/Mode.js"></script>
<!-- baseMove.js / gamepadAPI.js / notice.js は Mode.js が import する -->
</head>

<body>
	<!--
	  ・この画面はモードと難易度を選ぶだけ。選んだ結果は「次へ」のリンクに
	    乗せて次の画面へ渡すので、form も POST も使わない
	      選択   → /SelectGame       （難易度はゲームを選ぶ画面で決める）
	      ランダム → /RandCon?lv=難易度ID
	  ・カードと難易度の選び直し、「次へ」のリンク先の組み立ては Mode.js
	    （この画面に script を直接書かない。ほかの画面と同じ形にするため）
	  ・難易度は level テーブルの中身。増減してもこのJSPは直さなくてよい
	  ・data-fwd      … baseMove.js がカーソルを回す項目（上から順）
	    data-fwd-back … Bボタンで押す項目
	    data-fwd-msg  … サーブレットが入れた文の枠。baseMove.js が通知に流して空にする
	-->
	<main class="mode-container">

		<h1>ゲームモード選択</h1>

		<p class="srv-msg" data-fwd-msg>${modeError}</p>

		<section class="mode-area">

			<!-- 個々で遊ぶ -->
			<button type="button" class="mode-card selected" id="choiceButton"
				data-mode="choice" data-go="SelectGame" data-fwd>

				<span class="mode-icon choice-icon">☰</span>
				<span class="mode-name">選択</span>
				<span class="mode-description">個々で遊ぶ</span>

			</button>

			<!-- ランダム -->
			<button type="button" class="mode-card" id="randomButton"
				data-mode="random" data-go="RandCon" data-fwd>

				<span class="mode-icon random-icon">？</span>
				<span class="mode-name">ランダム</span>
				<span class="mode-description">通しで計5ゲーム</span>

			</button>

		</section>

		<!-- ランダムを選んだときだけ表示。中身は level テーブルの行ぶん -->
		<section id="difficultyArea" class="difficulty-area hidden">

			<p class="difficulty-title">難易度（5ゲーム共通）</p>

			<div class="difficulty-buttons">
<%
	if (lvs.isEmpty()) {
%>
				<p class="difficulty-none">難易度を読み込めませんでした。</p>
<%
	} else {
		boolean first = true;
		for (LvJb l : lvs) {
%>
				<button type="button" class="difficulty-button<%=first ? " selected" : ""%>"
					data-lv="<%=l.getId()%>" data-fwd><%=esc(l.getName())%></button>
<%
			first = false;
		}
	}
%>
			</div>

		</section>

		<!-- 画面下部 -->
		<div class="footer-buttons">

			<a href="${pageContext.request.contextPath}/MemberCon" class="footer-button back-button"
				data-fwd data-fwd-back>
				戻る
			</a>

			<!-- href は選んだモードと難易度に合わせて Mode.js が入れ替える -->
			<a href="${pageContext.request.contextPath}/SelectGame" class="footer-button next-button"
				id="nextBtn" data-fwd>
				次へ
			</a>

		</div>

		<!-- 操作ガイド -->
		<p class="guide">
			↑↓ カーソル移動 / A 決定 / B 戻る<br>
			ランダムは難易度も選んでから「次へ」
		</p>

	</main>
</body>

</html>
