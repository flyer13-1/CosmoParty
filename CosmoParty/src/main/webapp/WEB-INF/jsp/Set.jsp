<%-- 文字コードをUTF-8にする --%>
    <%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
        <!DOCTYPE html>
        <html lang="ja">

        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <%-- CSSは contextPath から絶対で指す。
                 相対のままだと、別のURLから開いたときに外れる --%>
            <link rel="stylesheet" href="${pageContext.request.contextPath}/css/Set.css">
            <%-- ボタンの色味は全画面共通。画面のCSSより後ろで読むこと --%>
            <link rel="stylesheet" href="${pageContext.request.contextPath}/css/button.css">
            <script defer type="module"
                src="${pageContext.request.contextPath}/js/Set.js"></script>
            <title>設定</title>
        </head>

        <body>
            <%--
              ・data-fwd      … baseMove.js がカーソルを回す項目（上から順に回る）
                data-fwd-back … Bボタンで押す項目
              ・音量は range。baseMove が ←→ で増減させる（Aでは動かない）
              ・言語のボタンは data-lang を持つ。訳は自前で持たず、ブラウザの
                翻訳機能に任せる方針なので、押すとその案内を出すだけ（Set.js）
              ・translate="no" … ブラウザの翻訳をかけられても、言語名そのものは
                訳されると意味が通らなくなるので外しておく
              ・BGMの audio 要素はここには置かない。sound.js が1つだけ持っていて、
                画面をまたいで鳴らしている。ここに置くと再生機が2つになる
            --%>

            <h1>設定</h1>
            <p>言語</p>
            <button type="button" class="lang-btn" data-lang="ja" data-fwd
                translate="no">日本語</button>
            <button type="button" class="lang-btn" data-lang="en" data-fwd
                translate="no">English</button>
            <button type="button" class="lang-btn" data-lang="ar" data-fwd
                translate="no">عربي</button>
            <br>
            <%-- BGMのオンオフ。←→ で選ぶ（baseMove が radio を見つけて
                 data-fwd の付いた囲みを「選び直す項目」として扱う）。
                 今どちらなのかは Set.js が読み込み時に入れる --%>
            <p>BGM</p>
            <div class="bgm-list" data-fwd>
                <label class="bgm-opt">
                    <input type="radio" name="bgm" value="on" checked>
                    <span class="bgm-name">オン</span>
                </label>
                <label class="bgm-opt">
                    <input type="radio" name="bgm" value="off">
                    <span class="bgm-name">オフ</span>
                </label>
            </div>

            <br>
            <label for="volume">音量</label>
            <input type="range" id="volume" min="0" max="100" value="50" data-fwd>

            <br>
            <%-- 戻る先はタイトル。history.back() だと、どこから開いたかで
                 行き先が変わってしまうので、行き先を決め打ちにする --%>
            <button type="button" id="backBtn" data-fwd data-fwd-back
                onclick="location.href='${pageContext.request.contextPath}/TitleCon'">戻る</button>

            <%-- 操作ガイド（ほかの画面と同じ役目） --%>
            <p class="guide">
                ↑↓ カーソル移動 / A 決定 / B 戻る<br>
                BGMと音量は ←→ で変える
            </p>

        </body>

        </html>