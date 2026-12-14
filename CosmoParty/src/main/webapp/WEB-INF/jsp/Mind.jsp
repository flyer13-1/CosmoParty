<%@ page language="java" contentType="text/html; charset=UTF-8"
pageEncoding="UTF-8" %>
<!DOCTYPE html>
<html lang="ja">
  <head>
    <meta charset="UTF-8" />
    <title>Rocket Fuel</title>
    <script>
      const contextPath = "${pageContext.request.contextPath}";
    </script>
    <link
      rel="stylesheet"
      href="${pageContext.request.contextPath}/css/Mind.css"
    />
    <%-- gamepadAPI.js は Mind.js が import するので、ここで読む必要はない
    （モジュールは同じURLなら1回しか動かないため、二重に書いても
    得は無く、読む順の勘違いのもとになる） --%>
    <script
      type="module"
      src="${pageContext.request.contextPath}/js/Mind.js"
    ></script>
  </head>

  <%-- data-bgm="off" … この画面ではBGMを鳴らさない印。
       Mind.js が爆発音のために sound.js を読み込むが、そのままだと
       BGMまで鳴り出してゲームの音を邪魔するので断っている --%>
  <body data-bgm="off">
    <%-- data-game … このゲームの game.id（GMindCon が入れる）。
    このゲームは点が無いのでDBには残らないが、ランダムモードの通しで
    「どのゲームが出たか」をサーバが知るために終了時にリザルトへ送る
    （doc/randMode.md） --%>
    <div id="game" data-game="${gameId}">
      <%-- 燃料タンク。 ・#meter … タンクの絵（img/gasTank.png）。大きさと位置は
      Mind.css ・#glass … 絵のガラス窓の部分だけを切り抜いた枠。
      中身がはみ出さないように、ここで切っている ・#fuel …
      たまっていく燃料。高さ（％）は Mind.js が入れる。 #glass
      の中に入れてあるので、100％＝窓の上端になる
      絵を差し替えて窓の位置が変わったら、Mind.css の #glass の 数字（left /
      width / bottom / height）だけを直せばよい --%>
      <div id="tankBox">
        <div id="meter">
          <div id="glass">
            <div id="fuel"></div>
          </div>
          <div id="mask">？？？</div>
        </div>

        <%-- 燃料の量はタンクのすぐ下。どのタンクの話か分かるように --%>
        <div id="info">燃料: <span id="fuelValue">0.0</span>L</div>
      </div>
      <div id="hose"></div>
      <%-- 今のターンの人のアバター。 絵は登録のときに選んだ色のもので、src は
      Mind.js の face() が ターンごとに入れ替える（ここでは空にしておく）。
      ゲスト（未ログイン）は 0（黒）になるので、必ず絵が出る --%>
      <img id="player" alt="プレイヤー" />
    </div>

    <%-- 誰の番かは、タンクの横に出るアバターと下のログで分かるので、
    「現在のターン」の行は置いていない --%>
    <%-- 押せるのは今のターンの人だけ（Mind.js の pushed）。
    その人に割り当てた台だけを見るので、横から押しても通らない。
    キーボードは使わない（Mind.js の KBD を true にしたときだけ、
    台が無い人が代わりに使える）。
    給油のしかたもここにまとめてある（燃料の枠には書かない） --%>
    <div id="controls">
      今のターンの人が給油します<br />
      自分のコントローラの A / B / X / Y を長押し
    </div>
    <div id="log">ログ：ゲーム開始</div>
  </body>
</html>
