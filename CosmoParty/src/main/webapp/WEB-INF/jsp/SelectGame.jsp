<%@ page language="java" contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<%@ page import="java.util.ArrayList" %>
<%@ page import="Model.LvJb" %>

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
	// SelectGame が入れたもの。null は来ない（サーブレット側で空リストに直している）
	@SuppressWarnings("unchecked")
	ArrayList<LvJb> lvs = (ArrayList<LvJb>) request.getAttribute("lvs");
%>

<!DOCTYPE html>
<html lang="ja">

<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">

<title>ゲーム選択</title>

<link rel="stylesheet" href="${pageContext.request.contextPath}/css/SelectGame.css?v=3">
<%-- ゲームの説明ポップアップ。抽選画面（Rand）と同じものを使う --%>
<link rel="stylesheet" href="${pageContext.request.contextPath}/css/popup.css">
<%-- ボタンの色味は全画面共通。画面のCSSより後ろで読むこと --%>
<link rel="stylesheet" href="${pageContext.request.contextPath}/css/button.css">
<script defer type="module" src="${pageContext.request.contextPath}/js/SelectGame.js"></script>
<!-- baseMove.js / gamepadAPI.js / notice.js は SelectGame.js が import する -->
</head>

<body>
	<!--
	  ・ゲームを選ぶ → ポップアップで難易度を選ぶ → /StartGame へ POST
	    （POST のあとサーバがゲームの画面へリダイレクトする）
	  ・難易度は level テーブルの中身。data-difficulty は level.id
	  ・data-fwd      … baseMove.js がカーソルを回す項目（上から順）
	    data-fwd-back … Bボタンで押す項目
	  ・まだ作っていないゲームは disabled。baseMove は disabled を飛ばすので、
	    カーソルも止まらない
	  ・カーソルの見た目は SelectGame.css の :focus
	-->

	<div class="container">

		<div class="titleArea">
			<h1>ゲーム選択</h1>
		</div>

		<div class="line"></div>

		<div class="gameArea">

			<button type="button" class="gameBtn" data-game="RapidTap" data-fwd>
				<div class="gameName">連打</div>
			</button>

			<button type="button" class="gameBtn" data-game="Mind" data-fwd>
				<div class="gameName">心理戦</div>
			</button>

			<button type="button" class="gameBtn" data-game="ChickenRace" data-fwd>
				<div class="gameName">チキンレース</div>
			</button>

			<button type="button" class="gameBtn" data-game="ChoiceGame" data-fwd>
				<div class="gameName">二者択一</div>
			</button>

			<button type="button" class="gameBtn" data-game="QuickDraw" data-fwd>
				<div class="gameName">早打ち勝負</div>
			</button>

			<!-- ここから下はまだ画面が無い（サーブレットが文字列を返すだけ）ので、
			     押せないようにしてある。作れたら disabled と「準備中」を外す -->
			<button type="button" class="gameBtn" data-game="Obstacle" disabled>
				<div class="gameName">障害物避け</div>
				<div class="soon">準備中</div>
			</button>

		</div>
	</div>

	<a href="${pageContext.request.contextPath}/ModeCon" class="backBtn" data-fwd data-fwd-back>
		戻る
	</a>

	<!-- 操作ガイド -->
	<p class="guide">
		↑↓ カーソル移動 / A 決定 / B 戻る
	</p>

	<!-- 背景を暗くするオーバーレイ -->
	<div id="popupOverlay" class="popupOverlay">

		<!-- ポップアップ本体 -->
		<div class="popup">

			<h2 id="popupTitle">ゲーム名</h2>

			<!-- 説明・映像エリア -->
			<div class="popupContent">

				<!-- プレイ映像。
				     ・data-video … 動画フォルダのURL（JSは contextPath を知らない）
				     ・video は1つだけ置いて src を差し替えて使い回す。
				       ゲームごとに6本並べると、開いていないぶんまで読み込む
				     ・src はここに書かない。SelectGame.js が開いたゲームのぶんを入れる
				     ・muted … 無いと自動再生がブラウザに止められる（音は付けない）
				     ・playsinline … 無いとスマホで勝手に全画面になる
				     ・preload="none" … 開いたゲームのぶんだけ読む
				     ・noMovie … 素材がまだ無い印。下の p / span を出して video を
				       隠す。読めたとき SelectGame.js が外す。
				       ファイル名の決まりは doc/README.md -->
				<div class="movieArea noMovie"
				     data-video="${pageContext.request.contextPath}/video/">
					<video id="movie" loop muted playsinline preload="none"></video>
					<p>プレイ映像</p>
					<span>※後から追加</span>
				</div>

				<!-- ゲーム説明 -->
				<div class="descriptionArea">
					<h3>ゲーム説明</h3>
					<p id="gameDescription">
						ゲームの説明文がここに表示されます。
					</p>
				</div>

			</div>

			<!-- 難易度・操作ボタン -->
			<div class="popupButtons">

				<button type="button" id="popupBack" class="popupBtn" data-fwd>
					戻る
				</button>

				<!-- 難易度は level テーブルの行ぶん。data-difficulty は level.id
				     （SelectGame.js がそのまま /StartGame へ送る） -->
<%
	for (LvJb l : lvs) {
%>
				<button type="button" class="popupBtn difficultyBtn"
					data-difficulty="<%=l.getId()%>" data-fwd><%=esc(l.getName())%></button>
<%
	}
%>

				<!-- 難易度を選ぶまで押せない（選んだら SelectGame.js が外す） -->
				<button type="button" id="gameStart" class="popupBtn startBtn" disabled data-fwd>
					ゲームスタート！
				</button>

			</div>

		</div>
	</div>

</body>

</html>
