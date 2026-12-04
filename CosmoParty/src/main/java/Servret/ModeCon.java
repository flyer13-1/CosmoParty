package Servret;

import java.io.IOException;

import jakarta.servlet.RequestDispatcher;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * モード選択画面。
 *
 * 画面を出すだけ。モードは「選択」か「ランダム」のどちらへ行くかという
 * 行き先の話なので、送って判定するものが無い（リンクで移動する）。
 *
 * ・選択   → /SelectGame（難易度はゲームを選ぶ画面で決める）
 * ・ランダム → /RandCon  （難易度は抽選の画面で決める。そこから先は
 *                         5ゲーム終わるまでサーバのセッションで管理する）
 */
@WebServlet("/ModeCon")
public class ModeCon extends HttpServlet {
	private static final long serialVersionUID = 1L;

	@Override
	protected void doGet(HttpServletRequest request, HttpServletResponse response)
			throws ServletException, IOException {

		//モード画面
		String forwardPath = "WEB-INF/jsp/Mode.jsp";
		RequestDispatcher dispatcher = request.getRequestDispatcher(forwardPath);
		dispatcher.forward(request, response);
	}

}
