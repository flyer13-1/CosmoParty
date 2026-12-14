package Servret;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;

import jakarta.servlet.RequestDispatcher;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import Model.RandJb;
import Model.scoreBO;

/**
 * リザルト画面。ゲームが終わったときに、どのゲームからでもここへ来る。
 *
 * doPost … ゲームが結果を POST してくる。forward で画面を出すので、URLは
 *          /ResultCon のままで中身は見えない（GET のクエリにしない理由）
 *            rank1〜rank4   … 1位から順の「プレイヤー番号（1〜4）」
 *                             例: 2Pが1位、1Pが2位 → rank1=2 & rank2=1
 *            score1〜score4 … そのプレイヤー番号の点数（省略可）
 *                             ※ 順位の順ではなく「P番号ごと」。連打の破壊数など。
 *                               点を持たないゲーム（心理戦）は送らなくてよい
 *            disp1〜disp4   … 点数の代わりに画面に出す文字（省略可）
 *                             ※ 点がそのままでは意味の分からないゲーム用。
 *                               早打ち勝負は「持ち点−合計時間」を点にしているので、
 *                               画面には "1.919 秒" のように送って出す。
 *                               DBに入れるのはあくまで score の方
 *            name1〜name4   … そのプレイヤー番号の名前（省略可）
 *                             ※ 誰がログインしているかはブラウザしか持っていない
 *                               ので送ってもらう。登録が無い名前は guest にする
 *            col1〜col4     … そのプレイヤー番号のアバターカラー番号（省略可）
 *                             players.color。登録した人は 1〜10、ゲストは 0
 *                             （黒のアバター）。範囲の外や未送信も 0 と同じ
 *                             扱いになる。アバター画像を選ぶためだけに使い、
 *                             DBには入れない
 *            game           … game.id（省略可）。点を送るゲームは必ず送る
 * doGet  … 結果なしで画面だけ出す（直接開いたときの確認用）
 *
 * 点（score）が1つでも来ていれば、score テーブルに1人1行で残す（keep）。
 * 難易度は送られてきた値ではなく、セッションの level.id を使う。
 * 残すのは1ゲームにつき1回だけ（ゲームの画面が立てた Ses.SVOK を使い切る）。
 * この画面で F5 を押すと同じ結果がもう一度 POST されるため。
 *
 * 「次へ」の行き先は、遊び方（session の mode）で決めてJSPに渡す。
 *   選択モード   → /SelectGame（別のゲームを選び直す）
 *   ランダムモード → /RandCon  （抽選画面に戻る。通しの途中）
 *                 → /AllResultCon（Ses.RMAX ゲーム終わったら総合結果へ）
 *   どちらでもない → /ModeCon  （直接開かれた・セッション切れ）
 *
 * ランダムモードのときは、この画面に来た時点で1ゲーム終わったことになるので、
 * ゲームIDと順位をセッションに溜める（series）。溜めた数が「何ゲーム終わったか」で、
 * 総合のポイントは AllResultCon が着順から計算する。
 * 詳しくは doc/randMode.md
 *
 * ※ Result.jsp は色を colors[プレイヤー番号 - 1] で引くので、1〜4 以外が
 *   混ざると画面が例外で落ちる。ここで範囲を確かめてから渡す。
 */
@WebServlet("/ResultCon")
public class ResultCon extends HttpServlet {
	private static final long serialVersionUID = 1L;

	/** 受け取る順位・点数の数（最大人数） */
	private static final int MAX = 4;

	/** 名前の長さの上限（players.name が VARCHAR(30) なので合わせる） */
	private static final int NMMX = 30;

	/** 点数の代わりに出す文字の長さの上限（"1.919 秒" が入れば足りる） */
	private static final int DPMX = 20;

	/**
	 * アバターカラー番号の範囲。
	 * 登録した人は 1〜10、ゲスト（未ログイン）は 0。
	 * 0 も通す（Result.jsp が黒のアバターを出すため）
	 */
	private static final int CLMN = 0;
	private static final int CLMX = 10;

	@Override
	protected void doGet(HttpServletRequest request, HttpServletResponse response)
			throws ServletException, IOException {

		next(request);
		forward(request, response);
	}

	@Override
	protected void doPost(HttpServletRequest request, HttpServletResponse response)
			throws ServletException, IOException {

		request.setCharacterEncoding("UTF-8");

		// 順位を受け取る（rank1 が1位）。
		// 数字でないもの・1〜MAXの外・同じ人が2回出てくるものは捨てる
		List<Integer> rankings = new ArrayList<Integer>();

		for (int i = 1; i <= MAX; i++) {
			Integer p = num(request.getParameter("rank" + i), 1, MAX);

			if (p != null && !rankings.contains(p)) {
				rankings.add(p);
			}
		}

		// 点数を受け取る（P番号で引ける形にする。添字0は使わない）
		// 送られていなければ null のまま → JSPは点数を出さない
		Integer[] scores = new Integer[MAX + 1];
		boolean has = false;

		for (int p = 1; p <= MAX; p++) {
			scores[p] = num(request.getParameter("score" + p), 0, Integer.MAX_VALUE);
			if (scores[p] != null) {
				has = true;
			}
		}

		// 名前を受け取る（点数と同じくP番号で引く形）。
		// 誰がログインしているかはブラウザしか知らないので送ってもらう。
		// 送られた名前をそのまま信用はせず、DBに登録がある名前かどうかを
		// scoreBO.save() の中で確かめ、無ければ guest にする
		String[] names = new String[MAX + 1];

		for (int p = 1; p <= MAX; p++) {
			names[p] = name(request.getParameter("name" + p));
		}

		// 画面にも「1P：名前」の形で出す。
		// ここに入るのはブラウザから来た文字なので、JSP 側で esc() を通すこと
		request.setAttribute("names", names);

		// 点数の代わりに出す文字（送られていなければ点数をそのまま出す）。
		// 名前と同じくブラウザから来た文字なので、JSP 側で esc() を通すこと。
		// DBには入れない（残すのは score の方）
		String[] disps = new String[MAX + 1];

		for (int p = 1; p <= MAX; p++) {
			disps[p] = text(request.getParameter("disp" + p), DPMX);
		}

		request.setAttribute("disps", disps);

		// アバターカラー番号を受け取る（点数・名前と同じくP番号で引く形）。
		// 登録のときに選んだ色で、img/◯◯Ava.png を選ぶのに使う。
		// ゲストは 0 で送られてくる。範囲の外（未送信・書き換え）は null に
		// して、画面側が 0（黒）に落とす。
		// DBには入れないので、ここで確かめるだけでよい
		Integer[] cols = new Integer[MAX + 1];

		for (int p = 1; p <= MAX; p++) {
			cols[p] = num(request.getParameter("col" + p), CLMN, CLMX);
		}

		request.setAttribute("cols", cols);

		request.setAttribute("rankings", rankings);
		if (has) {
			request.setAttribute("scores", scores);

			// 点があるゲームだけDBに残す（心理戦のように順位だけのゲームは残さない）
			keep(request, names, scores);
		}

		// ランダムモードなら、この結果を通しの記録に足す（next より先に呼ぶこと。
		// 「あと何ゲームか」で next の行き先が変わるため）
		series(request, rankings, names, cols);

		next(request);
		forward(request, response);
	}

	/**
	 * 結果を score テーブルに残す。1人1行。
	 *
	 * ・ゲームは、そのゲームの画面が POST で送ってきた game.id を使う
	 *   （どのゲームだったかを一番確かに知っているのはゲームの画面なので）
	 * ・難易度は セッションの level.id を使う。ゲーム選択やランダムで決めた値で、
	 *   ブラウザから送られてくる値ではないので書き換えられない
	 * ・保存できなくても何も投げない。リザルト画面はそのまま出す
	 *   （遊んだ結果が見られないほうが困るため。失敗はログに出す）
	 * ・この画面で F5 を押すと同じ結果がもう一度 POST されるので、
	 *   そのまま入れると記録が2件並ぶ。ゲームの画面が立てた「保存してよい」の
	 *   印（Ses.SVOK）を1回で使い切ることで、2件目を止める
	 */
	private void keep(HttpServletRequest request, String[] names, Integer[] scores) {
		try {
			// 保存してよいのは1回だけ。印が無ければ画面の読み直し（F5）
			if (request.getSession().getAttribute(Ses.SVOK) == null) {
				System.out.println("スコア未保存: 画面の読み直し（保存は1回だけ）");
				return;
			}

			request.getSession().removeAttribute(Ses.SVOK);

			Integer gameId = num(request.getParameter("game"), 1, Integer.MAX_VALUE);
			Object lvId = request.getSession().getAttribute(Ses.LVID);

			if (gameId == null || !(lvId instanceof Integer)) {
				// ゲームが game を送っていない / 難易度を通らずに来た
				System.out.println("スコア未保存: game=" + request.getParameter("game")
						+ " / " + Ses.LVID + "=" + lvId);
				return;
			}

			int done = new scoreBO().save(
					gameId.intValue(), ((Integer) lvId).intValue(), names, scores);

			System.out.println("スコア保存: " + done + "件");

		} catch (RuntimeException e) {
			System.out.println("スコアの保存に失敗しました（画面はそのまま出します）");
			e.printStackTrace();
		}
	}

	/**
	 * ランダムモードの通しに、このゲームの結果を1つ足す。
	 *
	 * ・選択モードや、モードを通っていないときは何もしない
	 * ・足すのは「ゲームID」と「順位」だけ。点は着順から決まるので持たない
	 * ・名前と色は総合結果に出すために上書きで持つ（通しの間ずっと同じ人たち）
	 *
	 * 二重に数えないための決まり（リザルトで F5 を押すと同じ結果がもう一度
	 * POST されるため）
	 *   ・もう RMAX ゲームぶん溜まっていたら足さない
	 *   ・同じゲームIDが既に入っていたら足さない（通しでは同じゲームは出ないので、
	 *     同じIDで来たら読み直しと見てよい）
	 */
	private void series(HttpServletRequest request, List<Integer> rankings,
			String[] names, Integer[] cols) {

		HttpSession session = request.getSession();

		if (!Ses.RANDOM.equals(session.getAttribute(Ses.MODE))) {
			return;
		}

		@SuppressWarnings("unchecked")
		ArrayList<RandJb> done = (ArrayList<RandJb>) session.getAttribute(Ses.RSRS);

		if (done == null) {
			done = new ArrayList<RandJb>();
			session.setAttribute(Ses.RSRS, done);
		}

		if (done.size() >= Ses.RMAX) {
			return;
		}

		// どのゲームだったか。ゲームの画面が送ってきた game.id を使う。
		// 送られていない（ひな形のゲームなど）ときは 0 にして、順位だけ残す
		Integer gameId = num(request.getParameter("game"), 1, Integer.MAX_VALUE);
		int id = (gameId == null) ? 0 : gameId.intValue();

		if (id != 0) {
			for (RandJb r : done) {
				if (r.getGame() == id) {
					return; // 同じゲームの結果が2回来た（画面の読み直し）
				}
			}
		}

		done.add(new RandJb(id, rankings));

		session.setAttribute(Ses.RNMS, names);
		session.setAttribute(Ses.RCLS, cols);
	}

	/**
	 * 「次へ」の行き先を組み立ててリクエストに入れる。
	 */
	private void next(HttpServletRequest request) {
		HttpSession session = request.getSession();
		Object mode = session.getAttribute(Ses.MODE);

		String to;
		if (Ses.CHOICE.equals(mode)) {
			to = "/SelectGame";
		} else if (Ses.RANDOM.equals(mode)) {
			// 通しが終わっていれば総合結果、まだなら次の抽選へ
			to = (count(session) >= Ses.RMAX) ? "/AllResultCon" : "/RandCon";
		} else {
			to = "/ModeCon";
		}

		request.setAttribute("nextUrl", request.getContextPath() + to);
	}

	/**
	 * ランダムモードで終わったゲーム数（セッションに溜まっている数）。
	 */
	private int count(HttpSession session) {
		Object o = session.getAttribute(Ses.RSRS);

		return (o instanceof List) ? ((List<?>) o).size() : 0;
	}

	/**
	 * リザルト画面を出す。
	 */
	private void forward(HttpServletRequest request, HttpServletResponse response)
			throws ServletException, IOException {

		//リザルト画面
		String forwardPath = "WEB-INF/jsp/Result.jsp";
		RequestDispatcher dispatcher = request.getRequestDispatcher(forwardPath);
		dispatcher.forward(request, response);
	}

	/**
	 * 画面から来た名前を整える。空や長すぎるものは画面を崩すので、ここで切る。
	 *
	 * ・前後の空白は落とす
	 * ・空なら null（名前を出さない）
	 * ・players.name は30文字までなので、それより長いものは切る
	 *
	 * ※ ここでは HTML の記号を落としていない。出すときに JSP の esc() を通すこと。
	 */
	private String name(String s) {
		return text(s, NMMX);
	}

	/**
	 * 画面から来た文字を整える。空なら null、長すぎれば mx 文字で切る。
	 *
	 * ※ ここでは HTML の記号を落としていない。出すときに JSP の esc() を通すこと。
	 */
	private String text(String s, int mx) {
		if (s == null) {
			return null;
		}

		String t = s.trim();

		if (t.isEmpty()) {
			return null;
		}

		return (t.length() > mx) ? t.substring(0, mx) : t;
	}

	/**
	 * 文字列を mn〜mx の整数にする。外れていれば null。
	 */
	private Integer num(String s, int mn, int mx) {
		if (s == null || s.isEmpty()) {
			return null;
		}

		int n;
		try {
			n = Integer.parseInt(s.trim());
		} catch (NumberFormatException e) {
			return null;
		}

		return (n >= mn && n <= mx) ? Integer.valueOf(n) : null;
	}

}
