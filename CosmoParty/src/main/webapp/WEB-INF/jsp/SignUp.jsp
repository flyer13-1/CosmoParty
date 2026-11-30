<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8"%>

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
	<main class="register-container">
		<h1>プレイヤー登録</h1>

		<!-- 登録フォーム -->
		<form action="${pageContext.request.contextPath}/SignUp" method="post">

			<!-- プレイヤー名 -->
			<div class="form-group">

				<label for="playerName">プレイヤー名</label> <input type="text"
					id="playerName" name="playerName" placeholder="name" maxlength="20"
					autocomplete="off" required>

				<p class="error-message">${nameError}</p>

			</div>


			<!-- パスワード -->
			<div class="form-group">

				<label for="password">パスワード</label> <input type="password"
					id="password" name="password" placeholder="●●●●●●"
					minlength="6" maxlength="20" autocomplete="new-password" required>

				<p class="error-message">${passwordError}</p>

			</div>


			<!-- パスワード再入力 -->
			<div class="form-group">

				<label for="confirmPassword"> パスワード（再度入力） </label> <input
					type="password" id="confirmPassword" name="confirmPassword"
					placeholder="●●●●●●" minlength="6" maxlength="20"
					autocomplete="new-password" required>

				<p class="error-message">${passwordMatchError}</p>

			</div>


			<!-- アバターカラー -->
			<div class="form-group color-group">

				<label>アバターカラー</label>

				<div class="color-list">

					<label class="color-option"> <input type="radio"
						name="color" value="1" required> <span
						class="color-circle" style="--avatar-color: #ff626c;"></span>
					</label> <label class="color-option"> <input type="radio"
						name="color" value="2"> <span class="color-circle"
						style="--avatar-color: #ff914d;"></span>
					</label> <label class="color-option"> <input type="radio"
						name="color" value="3"> <span class="color-circle"
						style="--avatar-color: #ffd43b;"></span>
					</label> <label class="color-option"> <input type="radio"
						name="color" value="4"> <span class="color-circle"
						style="--avatar-color: #a9e34b;"></span>
					</label> <label class="color-option"> <input type="radio"
						name="color" value="5"> <span class="color-circle"
						style="--avatar-color: #69db7c;"></span>
					</label> <label class="color-option"> <input type="radio"
						name="color" value="6"> <span class="color-circle"
						style="--avatar-color: #38d9a9;"></span>
					</label> <label class="color-option"> <input type="radio"
						name="color" value="7"> <span class="color-circle"
						style="--avatar-color: #66d9ff;"></span>
					</label> <label class="color-option"> <input type="radio"
						name="color" value="8"> <span class="color-circle"
						style="--avatar-color: #5c7cfa;"></span>
					</label> <label class="color-option"> <input type="radio"
						name="color" value="9"> <span class="color-circle"
						style="--avatar-color: #9775fa;"></span>
					</label> <label class="color-option"> <input type="radio"
						name="color" value="10"> <span class="color-circle"
						style="--avatar-color: #f065c2;"></span>
					</label>

				</div>

				<p class="error-message">${colorError}</p>

			</div>


			<!-- 登録結果 -->
			<p class="error-message">${registerError}</p>
			<p class="success-message">${registerSuccess}</p>


			<!-- 登録ボタン -->
			<div class="form-row">

				<button type="submit" class="register-btn">登録する</button>

			</div>

		</form>


		<!-- 戻る -->
		<div class="back-area">

			<a href="${pageContext.request.contextPath}/TitleCon"
				class="back-link"> ← 戻る </a>

		</div>

	</main>


</body>

</html>