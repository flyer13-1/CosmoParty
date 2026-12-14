<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8"%>
<!DOCTYPE html>
<html lang="ja">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>チキンレース</title>

    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/GChikin.css">
    <%-- ほかのゲーム画面と同じく ES Module で読む（gamepadAPI を import するため）。
         type="module" が無いと import の行で止まる --%>
    <script defer type="module" src="${pageContext.request.contextPath}/js/GChikin.js"></script>
</head>

<%-- data-bgm="off" … この画面ではBGMを鳴らさない印（sound.js が見る）。
     爆発音のために sound.js を読み込むが、そのままだとBGMまで鳴り出す。
     ゲームの音を邪魔しないよう断っている --%>
<body data-bgm="off">

    <%--
      ・人数は人数選択の画面で決めた値を使う（この画面では選ばせない）
      ・Pごとの区画は GChikin.js が人数ぶん作る
      ・data-image-path … 画像フォルダのURL。モジュールからは contextPath が
                          読めないので属性で渡している
      ・data-game       … このゲームの game.id。終了時にリザルトへ送り、
                          score.game_id に入る（GChikinCon が game テーブルから引いた値）
      ・data-lv         … 難易度の名前。ゲーム選択（またはランダム）で決めた値が
                          セッションに入っているので、それを渡す。
                          隕石が届くまでの速さが変わる
    --%>
    <main id="game"
          data-image-path="${pageContext.request.contextPath}/img/"
          data-game="${gameId}"
          data-lv="${sessionScope.lvName}">

        <!-- ゲームタイトル -->
        <header class="game-header">
            <h1>CHICKEN RACE</h1>
            <p>引きつけてから撃ち落とすほど高得点！ぶつかったら 0 点（距離の数字は出ません）</p>
        </header>

        <!-- 開始前のカウントダウン（中身は GChikin.js が書き換える） -->
        <section id="startScreen" class="overlay">
            <div class="start-panel">
                <h2>READY</h2>
                <p>自分のコントローラの A / B / X / Y で撃つ</p>
                <p class="lv-line">難易度：<span id="lv">-</span></p>
                <div id="countdown" class="count-num">3</div>
            </div>
        </section>

        <!-- ゲーム画面 -->
        <section id="gameArea" class="game-area"></section>

        <!-- 結果画面。少し見せてからリザルト画面へ進む -->
        <section id="resultScreen" class="overlay hidden">
            <div class="result-panel">
                <h2>GAME RESULT</h2>
                <div id="resultList"></div>
                <p class="to-result">まもなくリザルトへ…</p>
            </div>
        </section>

    </main>

</body>
</html>
