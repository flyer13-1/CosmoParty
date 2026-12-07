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
</head>

<body>

    <h1>隕石破壊ゲーム</h1>

    <div class="info">
        <div>破壊数：<span id="score">0</span></div>
        <div>残り時間：<span id="time">30</span>秒</div>
    </div>

    <div class="gameArea">
        <img src="${pageContext.request.contextPath}/img/隕石.png" id="meteor" alt="隕石">
    </div>

    <div class="hp-box">
        <div id="hpBar" class="hp-bar"></div>
    </div>

    <p>隕石HP：<span id="hpText"></span></p>

    <button id="attackButton">
        連打！！
    </button>

    <p id="message"></p>

    <script>

        // リザルトの入口。どのゲームも終わったらここへ順位を POST する
        // （rank1 が1位のプレイヤー番号。連打は今1人用なので 1P だけ）
        const RSURL = "${pageContext.request.contextPath}/ResultCon";

        // 終了メッセージを読む時間（ミリ秒）。経ったらリザルトへ
        const END_WAIT = 2500;

        let maxHp = Math.floor(Math.random() * 150) + 1;
        let hp = maxHp;

        let score = 0;
        let time = 30;
        let playing = true;
        let scale = 1;

        const meteor = document.getElementById("meteor");
        const hpBar = document.getElementById("hpBar");
        const hpText = document.getElementById("hpText");
        const scoreText = document.getElementById("score");
        const timeText = document.getElementById("time");
        const message = document.getElementById("message");
        const attackButton = document.getElementById("attackButton");

        function updateHP() {

            const percent = (hp / maxHp) * 100;

            hpBar.style.width = percent + "%";

            hpText.textContent = `${hp} / ${maxHp}`;

            if (percent > 60) {
                hpBar.style.backgroundColor = "limegreen";
            }
            else if (percent > 30) {
                hpBar.style.backgroundColor = "orange";
            }
            else {
                hpBar.style.backgroundColor = "red";
            }
        }

        function createMeteor() {

            maxHp = Math.floor(Math.random() * 150) + 1;
            hp = maxHp;

            scale = 1;

            meteor.style.transform = "scale(1)";

            updateHP();
        }

        // リザルト画面へ順位を送って移動する
        // ・aタグでは行けないので、ここだけ form を作って POST する
        //   （受け取るのは ResultCon。心理戦も同じ所へ送っている）
        // ・連打は1人用なので「1位 = 1P」だけを送る。
        //   何人かで競う形にしたら、順位の順に rank2, rank3… を足す
        function toResult() {

            const form = document.createElement("form");

            form.method = "POST";
            form.action = RSURL;

            const input = document.createElement("input");

            input.type = "hidden";
            input.name = "rank1";
            input.value = "1";

            form.appendChild(input);

            document.body.appendChild(form);
            form.submit();
        }

        function destroyMeteor() {

            score++;
            scoreText.textContent = score;

            message.textContent = "💥 隕石破壊！";

            createMeteor();

            setTimeout(() => {
                message.textContent = "";
            }, 500);
        }

        attackButton.addEventListener("click", () => {

            if (!playing) return;

            hp -= 10;

            if (hp <= 0) {

                hp = 0;
                updateHP();

                destroyMeteor();

            } else {

                updateHP();

            }

        });

        // 隕石が近づいてくる演出
        const meteorMove = setInterval(() => {

            if (!playing) return;

            scale += 0.02;

            meteor.style.transform =
                `scale(${scale}) rotate(${Date.now() / 50}deg)`;

        }, 100);

        const timer = setInterval(() => {

            time--;

            timeText.textContent = time;

            if (time <= 0) {

                playing = false;

                attackButton.disabled = true;

                clearInterval(timer);
                clearInterval(meteorMove);

                message.textContent =
                    `ゲーム終了！ ${score}個破壊しました！`;

                // 結果を読む間を置いてから、リザルト画面へ
                setTimeout(toResult, END_WAIT);

            }

        }, 1000);

        updateHP();

    </script>

</body>

</html>