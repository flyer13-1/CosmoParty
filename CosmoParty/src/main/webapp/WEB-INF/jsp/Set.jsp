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
            <title>設定</title>
        </head>

        <body>


            <h1>設定</h1>
            <p>言語</p>
            <button>日本語</button>
            <button>Engllish</button>
            <button>عربي</button>
            <br>
            <audio id="bgm" src="music.mp3" autoplay loop></audio>
            <label for="volume">音量</label>
            <input type="range" id="volume" min="0" max="100" value="50">

            <script>
                const bgm = document.getElementById("bgm");
                const volume = document.getElementById("volume");

                bgm.volume = 0.5;

                volume.addEventListener("input", () => {
                    bgm.volume = volume.value / 100;
                });
            </script>
            <br>
            <%-- 戻る先はタイトル。history.back() だと、どこから開いたかで
                 行き先が変わってしまうので、行き先を決め打ちにする --%>
            <button type="button"
                onclick="location.href='${pageContext.request.contextPath}/TitleCon'">戻る</button>


        </body>

        </html>