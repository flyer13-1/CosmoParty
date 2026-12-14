<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<%@ page import="java.util.ArrayList" %>
<%@ page import="Model.RandGameJb" %>

<%!
	// DBから来た文字をそのままHTMLに書かないための置き換え
	// （JSTLを入れていないので、Mode.jsp / Result.jsp と同じものをここでも持つ）
	private static String esc(String s) {
		if (s == null) {
			return "";
		}
		return s.replace("&", "&amp;")
		        .replace("<", "&lt;")
		        .replace(">", "&gt;")
		        .replace("\"", "&quot;");
	}

	// 抽選で当たったときに、ポップアップに出すゲームの説明。キーは game.name。
	//
	// ※ 同じ説明文を js/SelectGame.js の GAMES も持っている。
	//   game テーブルに説明文の列がまだ無いので、画面側で持つしかない。
	//   直すときは2か所そろえること（片方だけ直すと食い違う）
	private static final String[][] DESC = {
		{ "連打",
		  "制限時間内にボタンを連打して、誰が一番多く隕石を破壊できるかを競うゲームです。" },

		{ "心理戦",
		  "プレイヤーが順番にロケットへ給油します。給油中にタンクが満タンになると、"
		+ "ロケットが爆破してそのプレイヤーは脱落します。"
		+ "最後まで生き残ったプレイヤーが勝利するゲームです。" },

		{ "チキンレース",
		  "限界ギリギリを見極めながら、誰が最も良いタイミングで隕石を破壊できるかを"
		+ "競うゲームです。" },

		{ "二者択一",
		  "表示された2つの選択肢から一方を選び、勝敗を競うゲームです。" },

		{ "早打ち勝負",
		  "画面上に隕石が飛来してきたらボタンを押して破壊しよう。"
		+ "たまにガスタンクや人が飛来するから間違えてボタンを押さないでね。" },
	};

	// そのゲームの説明。見つからなければ空文字（ポップアップは出るが説明は空）
	private static String desc(String name) {
		for (String[] d : DESC) {
			if (d[0].equals(name)) {
				return d[1];
			}
		}
		return "";
	}
%>

<%
	// RandCon が入れたもの
	//   games   … 抽選に出すゲーム（5本）。done が true なら「もう出た」
	//   randNo  … 何ゲーム目か（1始まり）
	//   randMax … 通しの長さ（Ses.RMAX）
	//   lvName  … 難易度の名前（出すだけ）
	@SuppressWarnings("unchecked")
	ArrayList<RandGameJb> games = (ArrayList<RandGameJb>) request.getAttribute("games");

	Integer randNo = (Integer) request.getAttribute("randNo");
	Integer randMax = (Integer) request.getAttribute("randMax");
%>

<!DOCTYPE html>
<html lang="ja">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">

    <title>ゲーム抽選</title>

    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/Rand.css?v=3">
    <%-- 当たったゲームの説明ポップアップ。ゲーム選択と同じものを使う --%>
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/popup.css">
    <%-- ボタンの色味は全画面共通。画面のCSSより後ろで読むこと --%>
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/button.css">

    <%-- defer と type="module" を必ず付けること。
         付けないと body より先に動いて、カードを取れずに落ちる。
         ?v= はブラウザのキャッシュ外し。URLが同じだと古いJSが使われ続けるので、
         作りを変えたら数字を上げること（CSSの ?v= と同じ理由） --%>
    <script defer type="module" src="${pageContext.request.contextPath}/js/Rand.js?v=4"></script>
    <%-- baseMove.js / gamepadAPI.js は Rand.js が import する
         （ポップアップの「ゲームスタート！」をコントローラで押すため） --%>
</head>

<%-- data-bgm="off" … この画面ではBGMを鳴らさない印（sound.js が見る）。
     baseMove.js を読み込むと sound.js も付いてきてBGMが鳴り出すので断っている。
     抽選の音は後回しと決めたため。鳴らしたくなったらこの属性を外すだけでよい --%>
<body data-bgm="off">
    <%--
      ・抽選に出すゲームはサーブレット（RandCon の GMS）が決めている。
        画面が無いゲーム（障害物避け）は入っていない
      ・1回の通しで同じゲームは二度出さない。もう出たゲームには
        data-done が付いていて、Rand.js はそれを選ばない
      ・何ゲーム目か・点・出たゲームはサーバのセッションが持っている。
        この画面は「引いて見せて、行く」だけ（doc/randMode.md）
      ・data-no / data-max … 何ゲーム目か と 通しの長さ。文を組むのに使う
      ・data-lv            … 難易度の名前（通しの全ゲーム共通）。出すだけ
    --%>
    <div class="container" id="lottery"
        data-no="<%= (randNo == null) ? 1 : randNo.intValue() %>"
        data-max="<%= (randMax == null) ? 1 : randMax.intValue() %>"
        data-lv="${lvName}">

        <h1 id="lotteryTitle">ゲーム抽選中...</h1>

        <!-- 「3ゲーム目 / 全5ゲーム　難易度：normal」。文は Rand.js が入れる -->
        <div id="remainCount"></div>

        <%-- サーブレットが入れた文（ゲーム一覧が読めなかったときなど）。
             baseMove.js が読み込みのときに通知へ流して、この枠は空にする --%>
        <p class="srv-msg" data-fwd-msg>${randError}</p>

        <div class="gameArea">
<%
	if (games != null) {
		for (RandGameJb g : games) {
%>
            <!-- data-url  … 引かれたときの行き先
                 data-desc … ポップアップに出す説明（上の DESC）
                 data-done … もう出た -->
            <div class="gameCard<%= g.isDone() ? " done" : "" %>"
                data-url="<%= esc(g.getUrl()) %>"
                data-name="<%= esc(g.getName()) %>"
                data-desc="<%= esc(desc(g.getName())) %>"
                <%= g.isDone() ? "data-done" : "" %>><%= esc(g.getName()) %></div>
<%
		}
	}
%>
        </div>

        <div id="resultArea"></div>

    </div>

    <%--
      当たったゲームの説明ポップアップ。見た目は css/popup.css（ゲーム選択と同じ）。
      ・ゲーム選択の方にある「戻る」と難易度のボタンは置いていない。
        抽選は引き直せないし、難易度はモード選択で通しぶん決まっているため
      ・ボタンが1つだけなので .popupButtons に one を付ける（幅の指定が変わる）
      ・中身（ゲーム名・説明）と開くのは Rand.js。ドラムロールが止まってから出す
      ・data-fwd … baseMove.js がカーソルを置く項目。Aボタンで押せる
    --%>
    <div id="popupOverlay" class="popupOverlay">

        <div class="popup">

            <h2 id="popupTitle">ゲーム名</h2>

            <div class="popupContent">

                <!-- プレイ映像表示予定エリア -->
                <div class="movieArea">
                    <p>プレイ映像</p>
                    <span>※後から追加</span>
                </div>

                <div class="descriptionArea">
                    <h3>ゲーム説明</h3>
                    <p id="gameDescription"></p>
                </div>

            </div>

            <div class="popupButtons one">

                <button type="button" id="gameStart" class="popupBtn startBtn" data-fwd>
                    ゲームスタート！
                </button>

            </div>

        </div>
    </div>
</body>

</html>
