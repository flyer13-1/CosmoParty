package Servret;

import java.io.IOException;
import java.util.ArrayList;

import jakarta.servlet.RequestDispatcher;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import Model.LvJb;
import Model.scoreBO;

/**
 * ゲーム選択画面。
 *
 * 難易度（level テーブル）の一覧を渡して画面を出す。難易度はゲームごとに
 * 選ぶので、ここでは決めない（選んだ結果は /StartGame へ行く）。
 *
 * ※ 難易度は level.id で持つ（モード選択・抽選と同じ形）。
 *   画面に EASY / NORMAL / HARD をベタ書きしていたのをやめ、DBから描く。
 */
@WebServlet("/SelectGame")
public class SelectGame extends HttpServlet {
	private static final long serialVersionUID = 1L;

	@Override
	protected void doGet(HttpServletRequest request, HttpServletResponse response)
			throws ServletException, IOException {

		// 選択モードで遊んでいることを覚えておく。
		// モード選択はリンクで移動するだけなので、押されたことを知っているのは
		// 行き先のここだけ。リザルトの「次へ」でこの画面に戻すのに使う
		request.getSession().setAttribute(Ses.MODE, Ses.CHOICE);

		ArrayList<LvJb> lvs = new scoreBO().lvs();

		if (lvs == null) {
			// BO は失敗を null で返す。JSPに null を渡さないよう空リストに直す
			lvs = new ArrayList<LvJb>();
		}

		request.setAttribute("lvs", lvs);

		//ゲームセレクト画面
		String forwardPath = "WEB-INF/jsp/SelectGame.jsp";
		RequestDispatcher dispatcher = request.getRequestDispatcher(forwardPath);
		dispatcher.forward(request, response);
	}

	@Override
	protected void doPost(HttpServletRequest request, HttpServletResponse response)
			throws ServletException, IOException {
		doGet(request, response);
	}

}
