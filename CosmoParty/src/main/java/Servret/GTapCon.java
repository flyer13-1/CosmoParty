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
 * Servlet implementation class GTapCon
 */
@WebServlet("/GTapCon")
public class GTapCon extends HttpServlet {
	private static final long serialVersionUID = 1L;

	/** このゲームの game.name（init.sql で入れてある名前と同じにすること） */
	private static final String GAME = "連打";

    /**
     * @see HttpServlet#HttpServlet()
     */
    public GTapCon() {
        super();
        // TODO Auto-generated constructor stub
    }

	/**
	 * @see HttpServlet#doGet(HttpServletRequest request, HttpServletResponse response)
	 */
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
			throws ServletException, IOException {
		// TODO Auto-generated method stub

		// このゲームが game テーブルの何番かを調べて画面に渡す。
		// 画面はこれを終了時にリザルトへ送り、score.game_id に入る。
		// id を画面に直接書かないのは、DBを入れ直して id がずれたときに
		// 別のゲームとして保存されてしまうため（名前で引く）
		GameJb g = new scoreBO().findGame(GAME);

		if (g == null) {
			// game テーブルに行が無い。遊べはするので画面は出すが、保存はされない
			System.out.println("game テーブルに「" + GAME + "」がありません。スコアは保存されません");
		}

		request.setAttribute("gameId", (g == null) ? "" : Integer.valueOf(g.getId()));

		// このゲームを遊んだ印。リザルトは、この印があるときだけ結果を保存し、
		// 1回で使い切る。リザルトで画面を読み直す（F5）と同じ結果がもう一度
		// POST されるが、そのときは印がもう無いので2件目は入らない
		request.getSession().setAttribute(Ses.SVOK, Boolean.TRUE);

		//連打ゲーム画面
		String forwardPath = "WEB-INF/jsp/GTap.jsp";
		RequestDispatcher dispatcher = request.getRequestDispatcher(forwardPath);
		dispatcher.forward(request, response);
	}

	/**
	 * @see HttpServlet#doPost(HttpServletRequest request, HttpServletResponse response)
	 */
	protected void doPost(HttpServletRequest request, HttpServletResponse response) throws ServletException, IOException {
		// TODO Auto-generated method stub
		doGet(request, response);
	}

}
