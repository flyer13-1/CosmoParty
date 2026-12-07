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
 * doGet  … 結果なしで画面だけ出す（直接開いたときの確認用）
 *
 * 「次へ」の行き先は、遊び方（session の mode）で決めてJSPに渡す。
 *   選択モード   → /SelectGame（別のゲームを選び直す）
 *   ランダムモード → /RandCon  （抽選画面に戻る）
 *   どちらでもない → /ModeCon  （直接開かれた・セッション切れ）
 * ※ ランダムの「5ゲーム終わったら総合結果へ」は、残りゲーム数をサーバが
 *   持つようにしてから足す（今はブラウザ側が持っているので判断できない）
 *
 * ※ Result.jsp は色を colors[プレイヤー番号 - 1] で引くので、1〜4 以外が
 *   混ざると画面が例外で落ちる。ここで範囲を確かめてから渡す。
 */
@WebServlet("/ResultCon")
public class ResultCon extends HttpServlet {
	private static final long serialVersionUID = 1L;

	/** 受け取る順位・点数の数（最大人数） */
	private static final int MAX = 4;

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

		request.setAttribute("rankings", rankings);
		if (has) {
			request.setAttribute("scores", scores);
		}

		next(request);
		forward(request, response);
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
			to = "/RandCon";
		} else {
			to = "/ModeCon";
		}

		request.setAttribute("nextUrl", request.getContextPath() + to);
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
