<%-- 文字コードをUTF-8にする。
     この1行が無いと JSP のファイルが別の文字コードとして読まれ、
     日本語がすべて壊れる（href の「連打.css」まで化ける）--%>
<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<!DOCTYPE html>
<html lang="ja">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>隕石破壊ゲーム</title>

    <%-- CSSとimgは contextPath から絶対で指す。
         相対のままだと、別のURLから開いたときに外れる --%>
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/GTap.css">
    <%-- ボタンの色味は全画面共通。画面のCSSより後ろで読むこと --%>
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/button.css">
    <script defer type="module" src="${pageContext.request.contextPath}/js/GTap.js"></script>
    <%-- gamepadAPI.js / notice.js / sound.js は GTap.js が import する --%>
</head>

<%-- data-bgm="off" … この画面ではBGMを鳴らさない印（sound.js が見る）。
     爆発音のために sound.js を読み込むが、そのままだとBGMまで鳴り出す。
     ゲームの音を邪魔しないよう断っている --%>
<body data-bgm="off">
    <%--
      ・遊び方と終了後の送信は js/GTap.js（この画面に script を直接書かない）
      ・Pごとの区画（隕石・HPバー・破壊数・連打ボタン）は GTap.js が
        読み込み時に人数ぶん作る。人数は人数選択で決めた値
      ・隕石もHPも破壊数もPごとに独立している。1人で遊べば元の動きと同じ
      ・data-image-path … 画像フォルダのURL。モジュールからは contextPath が
        読めないので、属性で渡している。隕石の絵は大中小の3種類あって、
        どれを出すかは HP で決まる（選ぶのは GTap.js）
      ・data-game … このゲームの game.id。終了時にリザルトへ送り、
        score.game_id に入る（GTapCon が game テーブルから引いた値）
    --%>

    <h1>隕石破壊ゲーム</h1>

    <div class="info">
        <div>残り時間：<span id="time">30</span>秒</div>
        <div>難易度：<span id="lv">-</span></div>
    </div>

    <!-- Pごとの区画。中身は GTap.js が作る -->
    <div id="players" class="players"
        data-image-path="${pageContext.request.contextPath}/img/"
        data-game="${gameId}"
        data-lv="${sessionScope.lvName}"></div>

    <p id="message"></p>

</body>

</html>
