<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8"%>

<!DOCTYPE html>
<html lang="ja">

<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">

<title>プレイヤー登録</title>

   <link rel="stylesheet" href="${pageContext.request.contextPath}/css/SignUp.css">
   <%-- ボタンの色味は全画面共通。画面のCSSより後ろで読むこと --%>
   <link rel="stylesheet" href="${pageContext.request.contextPath}/css/button.css">
   <script defer type="module" src="${pageContext.request.contextPath}/js/SignUp.js"></script>
</head>

<body>
	<!--
	  画面操作は htmls/ と同じ作り（htmls/SignUp.html から移した）
	  ・novalidate … 入力チェックの文言は SignUp.js が全部出す（ブラウザの吹き出しは使わない）
	  ・data-fwd      … baseMove.js がカーソルを回す項目（上から順に回る）
	    data-fwd-back … Bボタンで押す項目
	    data-fwd-msg  … サーブレットが入れた文の枠。baseMove.js が通知に流して空にする
	-->
	<main class="register-container">

		<%-- 左：背景の転送ポットの上にアバターを立たせる。
		     中身（選んだ色の画像）は SignUp.js が入れ替える --%>
		<div class="ava-stage">
			<img id="avaView" class="ava-view" alt="選んだ色のアバター" hidden>
		</div>

		<%-- 右：入力 --%>
		<div class="form-side">

		<h1>プレイヤー登録</h1>
		<p>コントローラーの場合、矢印キーで選択し、Aボタンで決定します。</p>

		<!-- 登録フォーム -->
		<form id="signUpFrm" action="${pageContext.request.contextPath}/SignUp"
			method="post" novalidate>

			<!-- プレイヤー名 -->
			<div class="form-group">

				<label for="playerName">プレイヤー名</label> <input type="text"
					id="playerName" name="playerName" placeholder="name" maxlength="30"
					autocomplete="off" required data-fwd>

				<p class="error-message" data-fwd-msg>${nameError}</p>

			</div>


			<!-- パスワード -->
			<div class="form-group">

				<label for="password">パスワード</label> <input type="password"
					id="password" name="password" placeholder="●●●●●●"
					minlength="6" maxlength="20" autocomplete="new-password" required
					data-fwd>

				<p class="hint-message">
					↑→↓← は N / E / S / W、ほかに A / B / X / Y。6〜20文字
				</p>
				<p class="error-message" data-fwd-msg>${passwordError}</p>

			</div>


			<!-- パスワード再入力 -->
			<div class="form-group">

				<label for="confirmPassword"> パスワード（再度入力） </label> <input
					type="password" id="confirmPassword" name="confirmPassword"
					placeholder="●●●●●●" minlength="6" maxlength="20"
					autocomplete="new-password" required data-fwd>

				<p class="error-message" data-fwd-msg>${passwordMatchError}</p>

			</div>


			<!-- アバターカラー -->
			<div class="form-group color-group">

				<label>アバターカラー</label>

				<%--
				  まとまりごと1項目として扱う（←→ で色を選ぶ）

				  value   … players.color に入る番号（1〜10）
				  data-ava… その番号のアバター画像。SignUp.js が右の見本に出す
				  --avatar-color … 丸の色。画像から測った実際の色を入れてある
				                   （丸と絵の色が食い違わないように）

				  ※ 同じ対応を Result.jsp（AVA）と js/Mind.js（AVA）にも
				    書いてある。色を足す・画像を差し替えるときは3か所とも
				    直すこと。一覧と手順は doc/README.md の
				    「アバターカラー対応表」
				  増やすときは img に画像を足して、ここに1行足す
				  （登録で選べるのは 1〜10。0 はゲスト専用の黒なので
				    ここには並べない）
				--%>
				<div class="color-list" data-fwd>

					<%-- 赤を初めから選んでおく。選ばれていないと ←→ を押すまで
						 どの色にも印が付かず、アバターの見本も出ないため。
						 checked はこの1つだけに付けること（2つ以上付けると
						 後ろの方が勝つ） --%>
					<label class="color-option"> <input type="radio"
						name="color" value="1" required checked
						data-ava="${pageContext.request.contextPath}/img/redAva.png">
						<span class="color-circle" style="--avatar-color: #da290d;"></span>
					</label> <label class="color-option"> <input type="radio"
						name="color" value="2"
						data-ava="${pageContext.request.contextPath}/img/orengeAva.png">
						<span class="color-circle" style="--avatar-color: #f9820e;"></span>
					</label> <label class="color-option"> <input type="radio"
						name="color" value="3"
						data-ava="${pageContext.request.contextPath}/img/yellowAva.png">
						<span class="color-circle" style="--avatar-color: #fbd60b;"></span>
					</label> <label class="color-option"> <input type="radio"
						name="color" value="4"
						data-ava="${pageContext.request.contextPath}/img/limeGreenAva.png">
						<span class="color-circle" style="--avatar-color: #b2ca0d;"></span>
					</label> <label class="color-option"> <input type="radio"
						name="color" value="5"
						data-ava="${pageContext.request.contextPath}/img/greenAva.png">
						<span class="color-circle" style="--avatar-color: #8fca15;"></span>
					</label> <label class="color-option"> <input type="radio"
						name="color" value="6"
						data-ava="${pageContext.request.contextPath}/img/emeraldGreenAva.png">
						<span class="color-circle" style="--avatar-color: #14bb62;"></span>
					</label> <label class="color-option"> <input type="radio"
						name="color" value="7"
						data-ava="${pageContext.request.contextPath}/img/emeraldAva.png">
						<span class="color-circle" style="--avatar-color: #13c9a6;"></span>
					</label> <label class="color-option"> <input type="radio"
						name="color" value="8"
						data-ava="${pageContext.request.contextPath}/img/blueAva.png">
						<span class="color-circle" style="--avatar-color: #1d5daf;"></span>
					</label> <label class="color-option"> <input type="radio"
						name="color" value="9"
						data-ava="${pageContext.request.contextPath}/img/purpleAva.png">
						<span class="color-circle" style="--avatar-color: #7822cb;"></span>
					</label> <label class="color-option"> <input type="radio"
						name="color" value="10"
						data-ava="${pageContext.request.contextPath}/img/pinkAva.png">
						<span class="color-circle" style="--avatar-color: #f2439f;"></span>
					</label>

				</div>

				<%-- 選んだ色のアバターは、この画面の左側（.ava-stage）に出る。
				     画像は1枚ずつしか読まないので、10枚まとめて読む形にはしない
				     （1枚1MB前後あるため） --%>

				<p class="error-message" data-fwd-msg>${colorError}</p>

			</div>


			<!-- 登録結果 -->
			<p class="error-message" data-fwd-msg>${registerError}</p>
			<p class="success-message" data-fwd-msg>${registerSuccess}</p>


			<!-- 登録ボタン -->
			<div class="form-row">

				<button type="submit" class="register-btn" data-fwd>登録する</button>

			</div>

		</form>


		<!-- 戻る -->
		<div class="back-area">

			<a href="${pageContext.request.contextPath}/TitleCon"
				class="back-link" data-fwd data-fwd-back> ← 戻る </a>

		</div>

		</div><%-- /.form-side --%>

	</main>


</body>

</html>