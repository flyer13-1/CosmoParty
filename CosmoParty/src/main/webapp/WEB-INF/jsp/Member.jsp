<%-- 文字コードをUTF-8にする --%>
<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<!doctype html>
<html lang="ja">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <link rel="stylesheet" href="css/Member.css" />
    <script defer type="module" src="js/gamepadAPI.js"></script>
    <script defer type="module" src="js/Member.js"></script>
    <title>人数選択</title>
  </head>
  <body>
    <header>
      <h1>人数選択</h1>
      <ul>
        <li><button class="count" data-n="1">1人</button></li>
        <li><button class="count" data-n="2">2人</button></li>
        <li><button class="count" data-n="3">3人</button></li>
        <li><button class="count" data-n="4">4人</button></li>
      </ul>
    </header>
    <main>
      <article>
        <!-- jsは表示・非表示のみ-->
        <section id="connectPlace">
          <div class="player" data-n="1">
            <h3>1P</h3>
            <img id="pad1Img" src="img/hello.png" />
            <p id="pad1Text">Aボタンで参加</p>
            <div id="pad1Name" class="name"></div>
          </div>

          <div class="player" data-n="2" style="display: none">
            <h3>2P</h3>
            <img id="pad2Img" src="img/hello.png" />
            <p id="pad2Text">Aボタンで参加</p>
            <div id="pad2Name" class="name"></div>
          </div>

          <div class="player" data-n="3" style="display: none">
            <h3>3P</h3>
            <img id="pad3Img" src="img/hello.png" />
            <p id="pad3Text">Aボタンで参加</p>
            <div id="pad3Name" class="name"></div>
          </div>

          <div class="player" data-n="4" style="display: none">
            <h3>4P</h3>
            <img id="pad4Img" src="img/hello.png" />
            <p id="pad4Text">Aボタンで参加</p>
            <div id="pad4Name" class="name"></div>
          </div>
        </section>

        <!-- 名前の一覧（.list の中身）と説明文は Member.js が書き換える。
             input は表示専用（readonly）。文字はコントローラから入れる -->
        <section id="loginPlace" style="display: none">
          <div class="loginPlayer" data-n="1">
            <h3>1P</h3>
            <label for="login1Name">名前:</label>
            <input type="text" id="login1Name" readonly tabindex="-1" />
            <div id="login1List" class="list"></div>

            <label for="login1PW">パスワード:</label>
            <input type="password" id="login1PW" readonly tabindex="-1" />
            <p id="login1Hint" class="hint"></p>
          </div>

          <div class="loginPlayer" data-n="2" style="display: none">
            <h3>2P</h3>
            <label for="login2Name">名前:</label>
            <input type="text" id="login2Name" readonly tabindex="-1" />
            <div id="login2List" class="list"></div>

            <label for="login2PW">パスワード:</label>
            <input type="password" id="login2PW" readonly tabindex="-1" />
            <p id="login2Hint" class="hint"></p>
          </div>

          <div class="loginPlayer" data-n="3" style="display: none">
            <h3>3P</h3>
            <label for="login3Name">名前:</label>
            <input type="text" id="login3Name" readonly tabindex="-1" />
            <div id="login3List" class="list"></div>

            <label for="login3PW">パスワード:</label>
            <input type="password" id="login3PW" readonly tabindex="-1" />
            <p id="login3Hint" class="hint"></p>
          </div>

          <div class="loginPlayer" data-n="4" style="display: none">
            <h3>4P</h3>
            <label for="login4Name">名前:</label>
            <input type="text" id="login4Name" readonly tabindex="-1" />
            <div id="login4List" class="list"></div>

            <label for="login4PW">パスワード:</label>
            <input type="password" id="login4PW" readonly tabindex="-1" />
            <p id="login4Hint" class="hint"></p>
          </div>
        </section>

        <!-- 入力確認のボタン列は Member.js が各P分を作る（.player と同じ区切り） -->
        <section id="connectPad"></section>

        <button id="backBtn">戻る</button>
        <button id="fixBtn" disabled>参加人数を確定</button>
        <a href="${pageContext.request.contextPath}/ModeCon">
            <button id="nextBtn" >次へ</button>
        </a>
        
      </article>
    </main>
    
  </body>
</html>
