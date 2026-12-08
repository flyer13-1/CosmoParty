package Servret;

import java.io.IOException;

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
 *
 * ※ セッションに入れる名前は Ses にまとめてある。難易度は level.id で持つ
 *   （選択モードの StartGameCon も同じ形で入れる）
 */
@WebServlet("/RandCon")
public class RandCon extends HttpServlet {
	private static final long serialVersionUID = 1L;

	@Override
	protected void doGet(HttpServletRequest request, HttpServletResponse response)
			throws ServletException, IOException {

		HttpSession session = request.getSession();

		// ランダムモードで遊んでいることを覚えておく
		// （リザルトの「次へ」でこの画面に戻すのに使う）
		session.setAttribute(Ses.MODE, Ses.RANDOM);

		LvJb lv = new scoreBO().findLv(request.getParameter("lv"));

		if (lv != null) {
			// モード選択から来たとき（ランダムの1ゲーム目）
			session.setAttribute(Ses.LVID, Integer.valueOf(lv.getId()));
			session.setAttribute(Ses.LVNM, lv.getName());

		} else if (session.getAttribute(Ses.LVID) == null) {
			// 難易度が決まっていない（直接開かれた / セッションが切れた）
			response.sendRedirect(request.getContextPath() + "/ModeCon");
			return;
		}

		// 画面に出す用。セッションの値をそのまま使う（1ゲーム目も続きも同じ）
		request.setAttribute("lvName", session.getAttribute(Ses.LVNM));

		request.getRequestDispatcher("/WEB-INF/jsp/Rand.jsp").forward(request, response);
	}

}
