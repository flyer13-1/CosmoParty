<%-- 文字コードをUTF-8にする --%>
<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<!DOCTYPE html>
<html lang="ja">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <%-- (contextPath = /CosmoParty) --%>
    <link
      rel="stylesheet"
      href="${pageContext.request.contextPath}/css/Title.css"
    />
    <script
      defer
      type="module"
      src="${pageContext.request.contextPath}/js/Title.js"
    ></script>
    <title>Cosmo Party</title>

    <!-- 画面操作は Title.js が持つ（gamepadAPI.js / baseMove.js / notice.js は
         Title.js が import する）
         ・data-fwd … baseMove.js がカーソルを回す項目（上から順に回る）
           行き先は a 要素の href。カーソルは中の button に付ける（見た目の
           大きさがあり、フォーカスの枠がそのまま目印になるため）。
           JS からの click() は button で止まって a の遷移が起きないので、
           遷移は Title.js が href を読んで行う
         ・a 側の tabindex="-1" … Tab で同じ項目に2回止まらないようにする
           （操作の受け口は button 側に一本化する）
         ・戻る(B) は Title.js が「ボタンを押してください」に戻すので、
           data-fwd-back は付けない（タイトルより前のページは無い） -->
  </head>
  <body>
    <div id="message">
      <h1 id="title">Cosmo PartyⅡ</h1>

      <p id="start">ボタンを押してください</p>
    </div>
    <div id="menu">
      <a href="${pageContext.request.contextPath}/MemberCon" tabindex="-1">
        <button id="ゲームスタート" data-fwd>モード選択</button>
      </a>
      <a href="${pageContext.request.contextPath}/SignUp" tabindex="-1">
        <button id="ユーザ登録" data-fwd>ユーザー登録</button>
      </a>
      <a href="${pageContext.request.contextPath}/ScoreCon" tabindex="-1">
        <button id="スコア" data-fwd>スコア</button>
      </a>
      <a href="${pageContext.request.contextPath}/SetCon" tabindex="-1">
        <button id="設定" data-fwd>設定</button>
      </a>
      <button id="終了" data-fwd>終了</button>
    </div>

    <%-- 音源のクレジット。
         ・DOVA-SYNDROME の規約では表記は必須ではないが、書いてあると
           ありがたいとのことなので出す
         ・タイトル画面にだけ置く。全画面に出すものではないし、
           ゲーム中に出すと邪魔になるため
         ・data-fwd は付けない。押すものではないので、コントローラの
           カーソルは止まらなくてよい --%>
    <p class="credit">
      BGM「おさかなシャトルⅡ」Hupple / DOVA-SYNDROME
    </p>
  </body>
</html>
