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
 * モード選択画面。
 *
 * 画面を出すだけ。難易度（level テーブル）の一覧を渡して、あとは画面側で選ぶ。
 * 選んだ結果は「次へ」のリンクに乗って次の画面へ行くので、ここで受け取る
 * ものは無い（form も POST も使わない）。
 *
 * ・選択   → /SelectGame       （難易度はゲームを選ぶ画面で決める）
 * ・ランダム → /RandCon?lv=難易度ID（5ゲーム共通の難易度をここで決める）
 *
 * ※ 難易度の一覧は scoreBO.lvs() を使い回す（中身は DAO.lv.find()）。
 *   同じ SELECT を2か所に持たないため。LoginBO が SignUpDAO.find() を
 *   使い回しているのと同じ考え方。
 */
@WebServlet("/ModeCon")
public class ModeCon extends HttpServlet {
	private static final long serialVersionUID = 1L;

	@Override
	protected void doGet(HttpServletRequest request, HttpServletResponse response)
			throws ServletException, IOException {

		scoreBO bo = new scoreBO();
		ArrayList<LvJb> lvs = bo.lvs();

		if (lvs == null) {
			// BO は失敗を null で返す。JSPに null を渡さないよう空リストに直す
			lvs = new ArrayList<LvJb>();
			request.setAttribute("modeError",
					"難易度を読み込めませんでした。\nランダムは選べません。");
		}

		request.setAttribute("lvs", lvs);

		//モード画面
		String forwardPath = "WEB-INF/jsp/Mode.jsp";
		RequestDispatcher dispatcher = request.getRequestDispatcher(forwardPath);
		dispatcher.forward(request, response);
	}

}
