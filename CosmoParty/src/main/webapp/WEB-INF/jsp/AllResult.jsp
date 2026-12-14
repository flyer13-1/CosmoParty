<%@ page language="java" contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<%@ page import="java.util.ArrayList" %>
<%@ page import="java.util.List" %>
<%@ page import="Model.RandJb" %>

<%!
	/** ゲスト（未ログイン）の色。色なしは作らない決まり（doc/README.md） */
	private static final int GCL = 0;

	// アバターカラー番号（players.color）と画像の対応。
	// 添字0はゲスト（未ログイン）の黒。登録で選べるのは 1〜10。
	// ※ 同じ対応を SignUp.jsp（data-ava）・Result.jsp（AVA）・
	//   js/gamepadAPI.js（AVA）にも書いてある。
	//   色を足す・画像を差し替えるときは全部直すこと。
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
%>

<%
	// AllResultCon が入れたもの
	//   order     … 総合順に並べたP番号（強い順）
	//   place     … P番号で引く総合順位。同点なら同じ数字が入る
	//   pts       … P番号で引く合計ポイント
	//   series    … 遊んだゲームぶんの順位（出た順）。place(p) で着順が引ける
	//   gameNames … そのゲームの名前（出た順）。分からなければ null
	//   names     … P番号で引く名前。無ければ番号だけ出す
	//   cols      … P番号で引くアバターカラー番号。無ければ 0（黒）
	//   lvName    … 難易度の名前（出すだけ）
	@SuppressWarnings("unchecked")
	ArrayList<Integer> order = (ArrayList<Integer>) request.getAttribute("order");

	Integer[] place = (Integer[]) request.getAttribute("place");
	int[] pts = (int[]) request.getAttribute("pts");

	@SuppressWarnings("unchecked")
	List<RandJb> series = (List<RandJb>) request.getAttribute("series");

	@SuppressWarnings("unchecked")
	ArrayList<String> gameNames = (ArrayList<String>) request.getAttribute("gameNames");

	String[] names = (String[]) request.getAttribute("names");
	Integer[] cols = (Integer[]) request.getAttribute("cols");

	// 画像のURLを組み立てるのに使う
	String ctx = request.getContextPath();
%>

<!DOCTYPE html>
<html lang="ja">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">

    <title>総合結果</title>

    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/AllResult.css">
    <%-- ボタンの色味は全画面共通。画面のCSSより後ろで読むこと --%>
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/button.css">
    <%-- コントローラでボタンを押すためだけの js。表示はこのJSPが決めている --%>
    <script defer type="module" src="${pageContext.request.contextPath}/js/AllResult.js"></script>
</head>

<body>
    <%--
      ・ランダムモードの通しが終わったときだけ来る画面。
        点の計算（配点 22/19/17/15・同点の比べ方）は AllResultCon がやっている。
        このJSPは渡されたものを並べるだけ（doc/randMode.md）
      ・data-fwd      … baseMove.js がカーソルを回す項目（上から順）
        data-fwd-back … Bボタンで押す項目（タイトルへ）
    --%>
    <div class="all-screen">

        <div class="title-area">
            <h1>総合結果</h1>
            <p class="sub">
                難易度：${lvName}　／　<%= (series == null) ? 0 : series.size() %>ゲーム
            </p>

            <%-- サーブレットが入れた文（ゲーム名が読めなかったときなど）。
                 baseMove.js が読み込みのときに通知へ流して、この枠は空にする --%>
            <p class="srv-msg" data-fwd-msg>${allError}</p>
        </div>

        <div class="table-area">
<%
	if (order == null || order.isEmpty()) {
%>
            <p class="no-rec">結果がありません。</p>
<%
	} else {
%>
            <table class="all-table">

                <thead>
                    <tr>
                        <th class="col-place">総合</th>
                        <th class="col-name">プレイヤー</th>
<%
		for (int i = 0; i < series.size(); i++) {
			String gn = (gameNames == null || i >= gameNames.size())
					? null : gameNames.get(i);
%>
                        <!-- ゲーム名が分からないときは「◯ゲーム目」だけ出す -->
                        <th class="col-game">
                            <span class="gno"><%= i + 1 %>ゲーム目</span>
<%
			if (gn != null) {
%>
                            <span class="gname"><%= esc(gn) %></span>
<%
			}
%>
                        </th>
<%
		}
%>
                        <th class="col-pts">合計</th>
                    </tr>
                </thead>

                <tbody>
<%
		for (int i = 0; i < order.size(); i++) {
			int p = order.get(i).intValue();

			// 名前。送られていなければ番号だけ出す
			String nm = (names == null || p >= names.length) ? null : names[p];

			// アバターカラー番号。ゲストや未送信は GCL（0＝黒）
			Integer cl = (cols == null || p >= cols.length) ? null : cols[p];
			int col = (cl == null) ? GCL : cl.intValue();

			// 総合順位。同点なら前の人と同じ数字が入っている
			Integer pl = (place == null || p >= place.length) ? null : place[p];
%>
                    <tr<%= (i == 0) ? " class=\"top\"" : "" %>>

                        <td class="col-place">
                            <%= (pl == null) ? "-" : pl + "位" %>
                        </td>

                        <td class="col-name">
                            <!-- 登録のときに選んだ色のアバター。
                                 番号と画像の対応はこのファイルの上の AVA -->
                            <img class="avatar-img"
                                src="<%= ctx %>/img/<%= AVA[col] %>"
                                alt="<%= p %>Pのアバター">

                            <!-- 「1P：SORA」の形。名前が無ければ番号だけ。
                                 画面から来た文字なので必ず esc() を通す -->
                            <span class="pname">
                                <%= p %>P<%= (nm == null) ? "" : "：" + esc(nm) %>
                            </span>
                        </td>
<%
			for (RandJb g : series) {
				int at = g.place(p); // このゲームで何位だったか（0＝出ていない）
%>
                        <td class="col-game">
                            <%= (at == 0) ? "-" : at + "位" %>
                        </td>
<%
			}
%>
                        <td class="col-pts">
                            <%= (p < pts.length) ? pts[p] : 0 %>
                        </td>

                    </tr>
<%
		}
%>
                </tbody>

            </table>
<%
	}
%>
        </div>

        <!-- 下のボタン
             もう一度   … モード選択へ。難易度を選び直してから始める
                          （通しの点は、そこからランダムを選んだときに捨てられる）
             タイトルへ … タイトル画面へ。Bボタンでもここへ行く -->
        <div class="btn-area">

            <a href="${pageContext.request.contextPath}/ModeCon"
                class="all-button" data-fwd>
                <span>もう一度</span>
                <span class="controller-button">A</span>
            </a>

            <a href="${pageContext.request.contextPath}/TitleCon"
                class="all-button" data-fwd data-fwd-back>
                <span>タイトルへ</span>
                <span class="controller-button">B</span>
            </a>

        </div>

        <p class="guide">↑↓ カーソル移動 / A 決定 / B タイトルへ</p>

    </div>

</body>

</html>
