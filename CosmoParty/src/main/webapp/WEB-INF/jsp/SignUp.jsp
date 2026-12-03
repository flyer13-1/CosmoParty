<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>

	<!DOCTYPE html>
	<html lang="ja">

	<head>
		<meta charset="UTF-8">
		<meta name="viewport" content="width=device-width, initial-scale=1.0">

		<title>プレイヤー登録</title>

		<link rel="stylesheet" href="${pageContext.request.contextPath}/css/SignUp.css">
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
			<h1>プレイヤー登録</h1>
			<p>コントローラーの場合、矢印キーで選択し、Aボタンで決定します。</p>

			<!-- 登録フォーム -->
			<form id="signUpFrm" action="${pageContext.request.contextPath}/SignUp" method="post" novalidate>

				<!-- プレイヤー名 -->
				<div class="form-group">

					<label for="playerName">プレイヤー名</label> <input type="text" id="playerName" name="playerName"
						placeholder="name" maxlength="30" autocomplete="off" required data-fwd>

					<p class="error-message" data-fwd-msg>${nameError}</p>

				</div>


				<!-- パスワード -->
				<div class="form-group">

					<label for="password">パスワード</label> <input type="password" id="password" name="password"
						placeholder="●●●●●●" minlength="6" maxlength="20" autocomplete="new-password" required data-fwd>

					<p class="hint-message">
						↑→↓← は N / E / S / W、ほかに A / B / X / Y。6〜20文字
					</p>
					<p class="error-message" data-fwd-msg>${passwordError}</p>

				</div>


				<!-- パスワード再入力 -->
				<div class="form-group">

					<label for="confirmPassword"> パスワード（再度入力） </label> <input type="password" id="confirmPassword"
						name="confirmPassword" placeholder="●●●●●●" minlength="6" maxlength="20"
						autocomplete="new-password" required data-fwd>

					<p class="error-message" data-fwd-msg>${passwordMatchError}</p>

				</div>


				<!-- アバターカラー -->
				<div class="form-group color-group">

					<label>アバターカラー</label>

					<!-- まとまりごと1項目として扱う（←→ で色を選ぶ） -->
					<div class="color-list" data-fwd>

						<label class="color-option"> <input type="radio" name="color" value="1" required> <span
								class="color-circle" style="--avatar-color: #ff626c;"></span>
						</label> <label class="color-option"> <input type="radio" name="color" value="2"> <span
								class="color-circle" style="--avatar-color: #ff914d;"></span>
						</label> <label class="color-option"> <input type="radio" name="color" value="3"> <span
								class="color-circle" style="--avatar-color: #ffd43b;"></span>
						</label> <label class="color-option"> <input type="radio" name="color" value="4"> <span
								class="color-circle" style="--avatar-color: #a9e34b;"></span>
						</label> <label class="color-option"> <input type="radio" name="color" value="5"> <span
								class="color-circle" style="--avatar-color: #69db7c;"></span>
						</label> <label class="color-option"> <input type="radio" name="color" value="6"> <span
								class="color-circle" style="--avatar-color: #38d9a9;"></span>
						</label> <label class="color-option"> <input type="radio" name="color" value="7"> <span
								class="color-circle" style="--avatar-color: #66d9ff;"></span>
						</label> <label class="color-option"> <input type="radio" name="color" value="8"> <span
								class="color-circle" style="--avatar-color: #5c7cfa;"></span>
						</label> <label class="color-option"> <input type="radio" name="color" value="9"> <span
								class="color-circle" style="--avatar-color: #9775fa;"></span>
						</label> <label class="color-option"> <input type="radio" name="color" value="10"> <span
								class="color-circle" style="--avatar-color: #f065c2;"></span>
						</label>

					</div>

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

				<button type="button" onclick="history.back()">←戻る</button>

				<!--			<a href="${pageContext.request.contextPath}/TitleCon"-->
				<!--				class="back-link" data-fwd data-fwd-back> ← 戻る </a>-->

			</div>

		</main>


	</body>

	</html>