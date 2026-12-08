<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8"%>
<%@ page import="java.text.SimpleDateFormat"%>
<%@ page import="java.util.ArrayList"%>
<%@ page import="java.util.HashMap"%>
<%@ page import="Model.GameJb"%>
<%@ page import="Model.LvJb"%>
<%@ page import="Model.ScoreJb"%>
<%@ page import="Model.scoreBO"%>

<%!
	// 表に出す日付の形
	private static final String DATE_FMT = "yyyy/MM/dd";

	// 表に出す行数（scoreDAO の SQL が上位10件までしか返さないので、それに合わせる）
	private static final int ROWS = 10;

	// DBから来た文字をそのままHTMLに書かないための置き換え
	// （JSTLを入れていないので、ここで自前で持つ）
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
	// ScoreCon が入れたもの。null は来ない（サーブレット側で空リストに直している）
	@SuppressWarnings("unchecked")
	ArrayList<GameJb> games = (ArrayList<GameJb>) request.getAttribute("games");
	@SuppressWarnings("unchecked")
	ArrayList<LvJb> lvs = (ArrayList<LvJb>) request.getAttribute("lvs");
	@SuppressWarnings("unchecked")
	HashMap<String, ArrayList<ScoreJb>> ranks =
		(HashMap<String, ArrayList<ScoreJb>>) request.getAttribute("ranks");

	SimpleDateFormat dfmt = new SimpleDateFormat(DATE_FMT);
%>

<!DOCTYPE html>
<html lang="ja">

<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">

<title>ハイスコア</title>

<link rel="stylesheet" href="${pageContext.request.contextPath}/css/Score.css">
<%-- ボタンの色味は全画面共通。画面のCSSより後ろで読むこと --%>
<link rel="stylesheet" href="${pageContext.request.contextPath}/css/button.css">
<script defer type="module" src="${pageContext.request.contextPath}/js/Score.js"></script>
<!-- baseMove.js / gamepadAPI.js / notice.js は Score.js が import する -->
</head>

<body>
	<!--
	  ・HTMLの並びは「カーソルが回る順」（ゲーム → 難易度 → 戻る）。
	    画面の位置は Score.css の grid で作るので、並びと見た目は別もの
	  ・data-fwd      … baseMove.js がカーソルを回す項目
	    data-fwd-back … Bボタンで押す項目
	    data-fwd-msg  … サーブレットが入れた文の枠。baseMove.js が通知に流して空にする
	  ・表は全ゲーム×全難易度ぶんを先に描いてある。出し分けは Score.js
	-->
	<main class="score-screen">

		<!-- ① ゲーム一覧（DBにある分だけ） -->
		<section class="game-list">
<%
	for (GameJb g : games) {
%>
			<button type="button" class="game-btn" data-game="<%=g.getId()%>" data-fwd><%=esc(g.getName())%></button>
<%
	}
%>
		</section>

		<!-- ② 見出し -->
		<h1 class="score-title">ハイスコア</h1>

		<!-- ③ 難易度（まとまりごと1項目。←→ で選び直す） -->
		<div class="lv-list" data-fwd>
<%
	boolean first = true;
	for (LvJb l : lvs) {
%>
			<label class="lv-opt">
				<input type="radio" name="lv" value="<%=l.getId()%>"<%=first ? " checked" : ""%>>
				<span class="lv-name"><%=esc(l.getName())%></span>
			</label>
<%
		first = false;
	}
%>
		</div>

		<!-- ④ ランキング（ゲーム×難易度ぶんを全部描いて、Score.js が出し分ける） -->
		<div class="rank-area">

			<p class="no-rec" data-fwd-msg>${scoreError}</p>

<%
	for (GameJb g : games) {
		for (LvJb l : lvs) {
			String key = scoreBO.key(g.getId(), l.getId());
			ArrayList<ScoreJb> rows = ranks.get(key);
			int size = (rows == null) ? 0 : rows.size();
%>
			<div class="rank-box" data-key="<%=key%>">

				<table class="rank-tbl">
					<thead>
						<tr>
							<th>順位</th>
							<th>ユーザ名</th>
							<th>Score</th>
							<th>日付</th>
						</tr>
					</thead>
					<tbody>
<%
			// 記録が無い順位も枠だけ出す（行数が変わらないように）
			for (int i = 0; i < ROWS; i++) {
				ScoreJb s = (i < size) ? rows.get(i) : null;
%>
						<tr>
							<td><%=i + 1%></td>
							<td><%=(s == null) ? "" : esc(s.getPlayer())%></td>
							<td><%=(s == null) ? "" : s.getScore()%></td>
							<td><%=(s == null || s.getCreatedAt() == null) ? "" : dfmt.format(s.getCreatedAt())%></td>
						</tr>
<%
			}
%>
					</tbody>
				</table>
<%
			if (size == 0) {
%>
				<p class="no-rec">記録がありません。</p>
<%
			}
%>
			</div>
<%
		}
	}
%>
		</div>

		<!-- ⑤ 戻る と 操作ガイド -->
		<div class="back-area">
			<a href="${pageContext.request.contextPath}/TitleCon" class="back-btn" data-fwd data-fwd-back>戻る</a>

			<!-- 操作ガイド。暗くならないので、どちら側にいても読める -->
			<p class="guide">
				↑↓ ゲームを選ぶ<br>
				A で決定 → ←→ で難易度<br>
				難易度を選ぶとき ↑↓ で表を動かす<br>
				B で一つ戻る
			</p>
		</div>

	</main>
</body>

</html>
