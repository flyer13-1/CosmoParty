<%@ page language="java" contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<%@ page import="java.util.List" %>

<%!
	/** ゲスト（未ログイン）の色。色なしは作らない決まり（doc/README.md） */
	private static final int GCL = 0;

	// アバターカラー番号（players.color）と画像の対応。
	// 添字0はゲスト（未ログイン）の黒。登録で選べるのは 1〜10。
	// ※ 同じ対応を SignUp.jsp（data-ava）・AllResult.jsp（AVA）・
	//   js/gamepadAPI.js（AVA）にも書いてある。
	//   色を足す・画像を差し替えるときは4か所とも直すこと。
	//   一覧と手順は doc/README.md の「アバターカラー対応表」
	private static final String[] AVA = {
		"blackAva.png",
		"redAva.png",
		"orengeAva.png",
		"yellowAva.png",
		"limeGreenAva.png",
		"greenAva.png",
		"emeraldGreenAva.png",
		"emeraldAva.png",
		"blueAva.png",
		"purpleAva.png",
		"pinkAva.png"
	};

	// 画面から来た文字をそのままHTMLに書かないための置き換え
	// （JSTLを入れていないので、Mode.jsp / Score.jsp と同じものをここでも持つ）
	private static String esc(String s) {
		if (s == null) {
			return "";
		}
		return s.replace("&", "&amp;")
		        .replace("<", "&lt;")
		        .replace(">", "&gt;")
		        .replace("\"", "&quot;");
	}
%>

<%
	// ResultCon が入れたもの
	//   rankings … 1位から順のプレイヤー番号。無い（直接開いた）ことがある
	//   scores   … P番号で引く点数。点を持たないゲームでは入らない
	//   names    … P番号で引く名前。送られていない人は null（番号だけ出す）
	//   disps    … P番号で引く「点数の代わりに出す文字」。無ければ点数をそのまま出す
	//              （早打ち勝負は点が「持ち点−合計時間」なので "1.919 秒" が来る）
	//   cols     … P番号で引くアバターカラー番号（1〜10）。登録のときに選んだ色。
	//              ゲストや未送信は null（下の colors で番号どおりの色を出す）
	//   nextUrl  … 「次へ」の行き先（遊び方で変わる）
	@SuppressWarnings("unchecked")
	List<Integer> rankings = (List<Integer>) request.getAttribute("rankings");
	Integer[] scores = (Integer[]) request.getAttribute("scores");
	String[] names = (String[]) request.getAttribute("names");
	String[] disps = (String[]) request.getAttribute("disps");
	Integer[] cols = (Integer[]) request.getAttribute("cols");

	// 画像のURLを組み立てるのに使う
	String ctx = request.getContextPath();
%>

<!DOCTYPE html>
<html lang="ja">

<head>
    <meta charset="UTF-8">
    <title>リザルト</title>
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/Result.css?v=2">
    <%-- ボタンの色味は全画面共通。画面のCSSより後ろで読むこと --%>
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/button.css">
    <%-- コントローラで「次へ」を押すためだけの js。表示はこのJSPが決めている --%>
    <script defer type="module" src="${pageContext.request.contextPath}/js/Result.js"></script>
</head>

<body>

    <div class="result-screen">

        <!-- タイトル -->
        <div class="title-area">
            <h1>スコア</h1>
        </div>

        <!-- 順位表示 -->
        <div class="ranking-area">

<%
	if (rankings != null) {
		for (int i = 0; i < rankings.size(); i++) {
			int playerNumber = rankings.get(i);

			// 点数があるゲームだけ出す（心理戦のように順位だけのゲームもある）
			Integer sc = (scores == null) ? null : scores[playerNumber];

			// 名前。送られていなければ番号だけ出す
			String nm = (names == null || playerNumber >= names.length)
					? null : names[playerNumber];

			// 点数の代わりに出す文字。送られていなければ点数をそのまま出す
			String dp = (disps == null || playerNumber >= disps.length)
					? null : disps[playerNumber];

			// アバターカラー番号。登録のときに選んだ色で画像を出す。
			// ゲスト（未ログイン）や送られていないときは GCL（0＝黒）。
			// 色なしは作らない決まりなので、必ず絵が出る（doc/README.md）
			Integer cl = (cols == null || playerNumber >= cols.length)
					? null : cols[playerNumber];
			int col = (cl == null) ? GCL : cl.intValue();
%>
            <div class="player">

                <h2>
                    <%= i + 1 %>位
                </h2>

                <!-- 登録のときに選んだ色のアバター。
                     番号と画像の対応はこのファイルの上の AVA。
                     番号は ResultCon が 0〜10 か確かめてから渡している
                     （0 はゲスト＝黒） -->
                <img class="avatar avatar-img"
                    src="<%= ctx %>/img/<%= AVA[col] %>"
                    alt="<%= playerNumber %>Pのアバター">

                <!-- プレイヤー番号と名前。「1P：SORA」の形。
                     名前が来ていなければ「1P」だけ。
                     名前は画面から送られてきた文字なので必ず esc() を通す -->
                <div class="score-box">
                    <%= playerNumber %>P<%= (nm == null) ? "" : "：" + esc(nm) %>
                </div>

<%
			if (dp != null || sc != null) {
%>
                <!-- 点数（ゲームごとの数え方。連打なら破壊数）。
                     点の数字が人に分かりにくいゲームは、代わりに出す文字
                     （早打ち勝負なら "1.919 秒"）を送ってくるのでそちらを出す。
                     画面から送られてきた文字なので必ず esc() を通す -->
                <div class="score-num">
                    <%= (dp != null) ? esc(dp) : String.valueOf(sc) %>
                </div>
<%
			}
%>
            </div>
<%
		}
	} else {
%>
            <p class="no-rec">結果がありません。</p>
<%
	}
%>

        </div>

        <!-- 次へボタン
             行き先は ResultCon が遊び方で決めている
               選択モード   → ゲーム選択へ
               ランダムモード → 抽選へ
             Aボタンで押せるようにするのは js/Result.js（data-fwd が目印）。
             戻る先は無いので、Bボタンも同じ所へ行くようにしてある -->
        <div class="next-area">
            <a href="${nextUrl}" class="next-button" data-fwd data-fwd-back>
                <span>次へ</span>
                <span class="controller-button">A</span>
            </a>
        </div>

    </div>

</body>

</html>
