package Servret;

import java.io.IOException;
import java.util.ArrayList;

import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import Model.LvJb;
import Model.scoreBO;

/**
 * ランダムモードの抽選画面。
 *
 * モード選択から /RandCon?lv=難易度ID で来る。
 * 難易度は5ゲーム共通なので、ここで一度セッションに入れて、5ゲーム
 * 終わるまでサーバ側で持ち回す（画面側に持たせない）。
 *
 * ・lv が付いていれば、DBにある id か突き合わせてからセッションに入れる
 *   （URLを直接いじられても、知らない値は入らない）
 * ・lv が無くても、セッションに入っていれば続き（2ゲーム目以降）として扱う
 * ・どちらも無ければ難易度が決まっていないので、モード選択へ戻す
 */
@WebServlet("/RandCon")
public class RandCon extends HttpServlet {
	private static final long serialVersionUID = 1L;

	/** セッションに入れるときの名前。あとの画面とスコア保存で読む */
	public static final String S_LVID = "lvId"; // level.id（score.level_id に入れる値）
	public static final String S_LVNM = "lvName"; // level.name（画面に出す用）

	@Override
	protected void doGet(HttpServletRequest request, HttpServletResponse response)
			throws ServletException, IOException {

		HttpSession session = request.getSession();

		LvJb lv = findLv(request.getParameter("lv"));

		if (lv != null) {
			// モード選択から来たとき（ランダムの1ゲーム目）
			session.setAttribute(S_LVID, Integer.valueOf(lv.getId()));
			session.setAttribute(S_LVNM, lv.getName());

		} else if (session.getAttribute(S_LVID) == null) {
			// 難易度が決まっていない（直接開かれた / セッションが切れた）
			response.sendRedirect(request.getContextPath() + "/ModeCon");
			return;
		}

		// 画面に出す用。セッションの値をそのまま使う（1ゲーム目も続きも同じ）
		request.setAttribute("lvName", session.getAttribute(S_LVNM));

		request.getRequestDispatcher("/WEB-INF/jsp/Rand.jsp").forward(request, response);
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

		// 難易度の一覧は scoreBO.lvs() を使い回す（中身は DAO.lv.find()）。
		// 同じ SELECT を2か所に持たないため
		ArrayList<LvJb> lvs = new scoreBO().lvs();
		if (lvs == null) {
			return null;
		}

		for (LvJb l : lvs) {
			if (l.getId() == n) {
				return l;
			}
		}
		return null;
	}

}
