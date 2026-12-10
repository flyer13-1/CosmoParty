<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8"%>

<!doctype html>
<html lang="ja">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <link rel="stylesheet"
          href="${pageContext.request.contextPath}/css/Member.css" />
    <%-- ボタンの色味は全画面共通。画面のCSSより後ろで読むこと --%>
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/button.css">
    <script defer type="module"
            src="${pageContext.request.contextPath}/js/gamepadAPI.js"></script>
    <script defer type="module"
            src="${pageContext.request.contextPath}/js/Member.js"></script>
    <title>人数選択</title>

    <!-- 原本は htmls/Member.html。直すときはあちらを先に直す
         ・data-fwd      … baseMove.js がカーソルを回す項目（上から順に回る）
           data-fwd-back … Bボタンで押す項目
         ・名前の一覧は Login.js が contextPath/LoginCon から取る（相対の "LoginCon"）
         ・Login.js / baseMove.js / notice.js は Member.js が import する -->
  </head>
  <body>
    <header>
      <h1>人数選択</h1>
      <ul>
        <li><button class="count" data-n="1" data-fwd>1人</button></li>
        <li><button class="count" data-n="2" data-fwd>2人</button></li>
        <li><button class="count" data-n="3" data-fwd>3人</button></li>
        <li><button class="count" data-n="4" data-fwd>4人</button></li>
      </ul>
    </header>
    <main>
      <article>
        <!-- jsは表示・非表示のみ-->
        <section id="connectPlace">
          <div class="player" data-n="1">
            <h3>1P</h3>
            <img id="pad1Img"
                 src="${pageContext.request.contextPath}/img/hello.png" />
            <p id="pad1Text">STARTボタンで参加</p>
            <div id="pad1Name" class="name"></div>
          </div>

          <div class="player" data-n="2" style="display: none">
            <h3>2P</h3>
            <img id="pad2Img"
                 src="${pageContext.request.contextPath}/img/hello.png" />
            <p id="pad2Text">STARTボタンで参加</p>
            <div id="pad2Name" class="name"></div>
          </div>

          <div class="player" data-n="3" style="display: none">
            <h3>3P</h3>
            <img id="pad3Img"
                 src="${pageContext.request.contextPath}/img/hello.png" />
            <p id="pad3Text">STARTボタンで参加</p>
            <div id="pad3Name" class="name"></div>
          </div>

          <div class="player" data-n="4" style="display: none">
            <h3>4P</h3>
            <img id="pad4Img"
                 src="${pageContext.request.contextPath}/img/hello.png" />
            <p id="pad4Text">STARTボタンで参加</p>
            <div id="pad4Name" class="name"></div>
          </div>
        </section>

        <!-- 名前の option と説明文は Member.js が作る（一覧はサーバから取る）。
             select も input も表示専用。選択と文字入力はコントローラから行う -->
        <section id="loginPlace" style="display: none">
          <div class="loginPlayer" data-n="1">
            <h3>1P</h3>
            <label for="login1Name">名前:</label>
            <select id="login1Name" size="5" tabindex="-1"></select>

            <label for="login1PW">パスワード:</label>
            <input type="password" id="login1PW" readonly tabindex="-1" />
            <p id="login1Hint" class="hint"></p>
          </div>

          <div class="loginPlayer" data-n="2" style="display: none">
            <h3>2P</h3>
            <label for="login2Name">名前:</label>
            <select id="login2Name" size="5" tabindex="-1"></select>

            <label for="login2PW">パスワード:</label>
            <input type="password" id="login2PW" readonly tabindex="-1" />
            <p id="login2Hint" class="hint"></p>
          </div>

          <div class="loginPlayer" data-n="3" style="display: none">
            <h3>3P</h3>
            <label for="login3Name">名前:</label>
            <select id="login3Name" size="5" tabindex="-1"></select>

            <label for="login3PW">パスワード:</label>
            <input type="password" id="login3PW" readonly tabindex="-1" />
            <p id="login3Hint" class="hint"></p>
          </div>

          <div class="loginPlayer" data-n="4" style="display: none">
            <h3>4P</h3>
            <label for="login4Name">名前:</label>
            <select id="login4Name" size="5" tabindex="-1"></select>

            <label for="login4PW">パスワード:</label>
            <input type="password" id="login4PW" readonly tabindex="-1" />
            <p id="login4Hint" class="hint"></p>
          </div>
        </section>

        <!-- 入力確認のボタン列は Member.js が各P分を作る（.player と同じ区切り） -->
        <section id="connectPad"></section>

        <!-- 戻る。data-to が行き先（この画面の前はタイトル）。
             ログイン中は画面を出ずに人数選択へ戻すので、その判断は Member.js。
             モジュールからは contextPath が読めないので属性で渡している -->
        <button id="backBtn" data-fwd data-fwd-back
          data-to="${pageContext.request.contextPath}/TitleCon">戻る</button>

        <!-- B長押しの進捗（戻るボタンの上に出る円ゲージ）
             ・ログイン中は単一カーソルを使わないので、B の長押しを戻るに使う
             ・Member.js が --p（0〜100）を書き換えて輪を伸ばす
             ・押していないときは hidden -->
        <div id="holdRing" class="hold-ring" hidden><span>B</span></div>

        <!-- 操作ガイド。中身はフェーズで変わるので Member.js が入れる
             （Score.jsp の .guide と同じ役目） -->
        <p id="guide" class="guide"></p>
        <button id="fixBtn" data-fwd disabled>参加人数を確定</button>
        <button id="nextBtn" disabled style="display: none">次へ</button>
      </article>
    </main>
  </body>
</html>
