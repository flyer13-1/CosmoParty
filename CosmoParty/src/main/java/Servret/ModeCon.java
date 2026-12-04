package Servret;

import java.io.IOException;
import java.util.ArrayList;

import jakarta.servlet.RequestDispatcher;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import Model.LvJb;
import Model.scoreBO;

/**
 * モード選択画面。
 *
 * doGet  … 難易度（level テーブル）の一覧を渡して画面を出す。
 *          難易度を画面側に埋め込まず毎回DBから取るのは、level が増えても
 *          JSPを直さなくて済むようにするため。
 * doPost … 「次へ」の受け取り。選ばれたモードと難易度をセッションに入れて、
 *          モードごとの画面へ送る（選択→/SelectGame、ランダム→/RandCon）。
 *
 * ※ 難易度の一覧は scoreBO.lvs() を使い回す（中身は DAO.lv.find()）。
 *   同じ SELECT を2か所に持たないため。LoginBO が SignUpDAO.find() を
 *   使い回しているのと同じ考え方。
 */
@WebServlet("/ModeCon")
public class ModeCon extends HttpServlet {
	private static final long serialVersionUID = 1L;

	/** モードの値（Mode.jsp の hidden と合わせる） */
	private static final String M_CHOICE = "choice";
	private static final String M_RANDOM = "random";

	/** セッションに入れるときの名前。あとの画面とスコア保存で読む */
	public static final String S_MODE = "mode"; // "choice" / "random"
	public static final String S_LVID = "lvId"; // level.id（score.level_id に入れる値）
	public static final String S_LVNM = "lvName"; // level.name（画面に出す用）

	/**
	 * モード選択画面を出す。
	 * ・難易度が読めなかったときは空リストを渡し、説明を画面に出す
	 *   （Mode.jsp の data-fwd-msg → baseMove.js が通知に流す）
	 * ・一度「次へ」を押してから戻ってきた場合は、前に選んだものを選び直した
	 *   状態で出す
	 */
	@Override
	protected void doGet(HttpServletRequest request, HttpServletResponse response)
			throws ServletException, IOException {

		scoreBO bo = new scoreBO();
		ArrayList<LvJb> lvs = bo.lvs();

		if (lvs == null) {
			// BO は失敗を null で返す。JSPに null を渡さないよう空リストに直す
			lvs = new ArrayList<LvJb>();

			// back() から来た場合は、その説明を消さずに後ろへ足す
			Object had = request.getAttribute("modeError");
			String msg = "難易度を読み込めませんでした。\nランダムは選べません。";
			request.setAttribute("modeError", had == null ? msg : had + "\n" + msg);
		}

		request.setAttribute("lvs", lvs);

		// 前に選んだもの（無ければ JSP 側が既定を使う）
		HttpSession session = request.getSession();
		request.setAttribute("modeSel", session.getAttribute(S_MODE));
		request.setAttribute("lvSel", session.getAttribute(S_LVID));

		//モード画面
		String forwardPath = "WEB-INF/jsp/Mode.jsp";
		RequestDispatcher dispatcher = request.getRequestDispatcher(forwardPath);
		dispatcher.forward(request, response);
	}

	/**
	 * 「次へ」の受け取り。
	 * ・mode は choice / random のどちらか。それ以外は画面に戻す
	 * ・difficulty は level.id。DBにある id かどうかを突き合わせてから使う
	 *   （画面の hidden を書き換えられても、知らない値はセッションに入れない）
	 * ・選択モードはゲームごとに難易度を選び直すので、ここでは難易度を見ない
	 */
	@Override
	protected void doPost(HttpServletRequest request, HttpServletResponse response)
			throws ServletException, IOException {

		request.setCharacterEncoding("UTF-8");

		String mode = request.getParameter("mode");

		if (!M_CHOICE.equals(mode) && !M_RANDOM.equals(mode)) {
			back(request, response, "モードを選んでください。");
			return;
		}

		HttpSession session = request.getSession();
		session.setAttribute(S_MODE, mode);

		// 選択モード … 難易度はゲームを選ぶ画面で決めるので、ここでは持たない
		if (M_CHOICE.equals(mode)) {
			session.removeAttribute(S_LVID);
			session.removeAttribute(S_LVNM);
			response.sendRedirect(request.getContextPath() + "/SelectGame");
			return;
		}

		// ランダムモード … 5ゲーム共通の難易度をここで決める
		LvJb lv = findLv(request.getParameter("difficulty"));

		if (lv == null) {
			back(request, response, "難易度を選んでください。");
			return;
		}

		session.setAttribute(S_LVID, Integer.valueOf(lv.getId()));
		session.setAttribute(S_LVNM, lv.getName());

		response.sendRedirect(request.getContextPath() + "/RandCon");
	}

	/**
	 * 送られてきた難易度の id が DB にあるか調べて、その1件を返す。
	 * 数字でない・DBに無い・読めない場合は null。
	 */
	private LvJb findLv(String id) {
		if (id == null || id.isEmpty()) {
			return null;
		}

		int n;
		try {
			n = Integer.parseInt(id);
		} catch (NumberFormatException e) {
			return null;
		}

		ArrayList<LvJb> lvs = new scoreBO().lvs();
		if (lvs == null) {
			return null;
		}

		for (LvJb lv : lvs) {
			if (lv.getId() == n) {
				return lv;
			}
		}
		return null;
	}

	/**
	 * 入力がおかしかったときに、説明を付けてモード選択画面へ戻す。
	 * （doGet を通すので、難易度の一覧は入れ直される）
	 */
	private void back(HttpServletRequest request, HttpServletResponse response, String msg)
			throws ServletException, IOException {
		request.setAttribute("modeError", msg);
		doGet(request, response);
	}

}
