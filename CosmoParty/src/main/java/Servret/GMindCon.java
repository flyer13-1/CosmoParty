package Servret;

import java.io.IOException;

import jakarta.servlet.RequestDispatcher;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import Model.GameJb;
import Model.scoreBO;

/**
 * 心理戦の画面。
 */
@WebServlet("/GMindCon")
public class GMindCon extends HttpServlet {
	private static final long serialVersionUID = 1L;

	/** このゲームの game.name（init.sql で入れてある名前と同じにすること） */
	private static final String GAME = "心理戦";

    /**
     * @see HttpServlet#HttpServlet()
     */
    public GMindCon() {
        super();
    }

	/**
	 * @see HttpServlet#doGet(HttpServletRequest request, HttpServletResponse response)
	 */
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
			throws ServletException, IOException {

		// このゲームが game テーブルの何番かを調べて画面に渡す（ほかのゲームと同じ形）。
		//
		// ※ このゲームは点が無いので、リザルトは score テーブルに1行も残さない
		//   （ResultCon は点が1つでも来たときだけ保存する）。
		//   それでも id を渡すのは、ランダムモードの通しで「どのゲームが出たか」を
		//   サーバが知るため。これが無いと心理戦だけ二度出ることがあり、
		//   総合結果にゲーム名も出せない（doc/randMode.md）
		GameJb g = new scoreBO().findGame(GAME);

		if (g == null) {
			// game テーブルに行が無い。遊べはするので画面は出す
			System.out.println("game テーブルに「" + GAME + "」がありません。"
					+ "ランダムモードで二度出ることがあります（doc/init.sql を確認）");
		}

		request.setAttribute("gameId", (g == null) ? "" : Integer.valueOf(g.getId()));

		// このゲームを遊んだ印。リザルトは、この印があるときだけ結果を保存し、
		// 1回で使い切る。リザルトで画面を読み直す（F5）と同じ結果がもう一度
		// POST されるが、そのときは印がもう無いので2件目は入らない
		request.getSession().setAttribute(Ses.SVOK, Boolean.TRUE);

		//心理戦画面
		String forwardPath = "WEB-INF/jsp/Mind.jsp";
		RequestDispatcher dispatcher = request.getRequestDispatcher(forwardPath);
		dispatcher.forward(request, response);
	}

    // 順位の受け取りは ResultCon に移した（リザルトの入口を1本にするため）。
    // Mind.js はゲームが終わったら /ResultCon へ POST する

}
