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

/**
 * リザルト画面。ゲームが終わったときに、どのゲームからでもここへ来る。
 *
 * doPost … ゲームが順位を POST してくる。
 *          rank1 が1位、rank2 が2位… の「プレイヤー番号（1〜4）」。
 *          例: 2Pが1位、1Pが2位 → rank1=2 & rank2=1
 * doGet  … 順位なしで画面だけ出す（直接開いたときの確認用）
 *
 * ※ 以前は心理戦が /GMindCon に POST して、そのサーブレットの中で
 *   Result.jsp へ forward していた。ゲームが増えるたびに同じ受け取り処理が
 *   増えるので、リザルトの入口はここ1本にまとめた。
 *
 * ※ Result.jsp は色を colors[プレイヤー番号 - 1] で引くので、1〜4 以外が
 *   混ざると画面が例外で落ちる。ここで範囲を確かめてから渡す。
 */
@WebServlet("/ResultCon")
public class ResultCon extends HttpServlet {
	private static final long serialVersionUID = 1L;

	/** 受け取る順位の数（最大人数） */
	private static final int MAX = 4;

	@Override
	protected void doGet(HttpServletRequest request, HttpServletResponse response)
			throws ServletException, IOException {

		//リザルト画面
		String forwardPath = "WEB-INF/jsp/Result.jsp";
		RequestDispatcher dispatcher = request.getRequestDispatcher(forwardPath);
		dispatcher.forward(request, response);
	}

	@Override
	protected void doPost(HttpServletRequest request, HttpServletResponse response)
			throws ServletException, IOException {

		request.setCharacterEncoding("UTF-8");

		// 順位を受け取る（rank1 が1位）。
		// 数字でないもの・1〜4の外・同じ人が2回出てくるものは捨てる
		List<Integer> rankings = new ArrayList<Integer>();

		for (int i = 1; i <= MAX; i++) {
			Integer p = num(request.getParameter("rank" + i));

			if (p != null && !rankings.contains(p)) {
				rankings.add(p);
			}
		}

		// リクエストスコープに順位を保存
		request.setAttribute("rankings", rankings);

		// リザルト画面へ転送
		request.getRequestDispatcher("WEB-INF/jsp/Result.jsp").forward(request, response);
	}

	/**
	 * プレイヤー番号の文字列を 1〜MAX の整数にする。外れていれば null。
	 */
	private Integer num(String s) {
		if (s == null || s.isEmpty()) {
			return null;
		}

		int n;
		try {
			n = Integer.parseInt(s.trim());
		} catch (NumberFormatException e) {
			return null;
		}

		return (n >= 1 && n <= MAX) ? Integer.valueOf(n) : null;
	}

}
