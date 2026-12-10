package Servret;

import java.io.IOException;
import java.util.ArrayList;
import java.util.HashMap;

import jakarta.servlet.RequestDispatcher;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import Model.GameJb;
import Model.LvJb;
import Model.ScoreJb;
import Model.scoreBO;

/**
 * ハイスコア画面。
 *
 * 画面を開いたときに一度だけ、ゲーム一覧・難易度一覧・ランキング全件を渡す。
 * ゲームや難易度を切り替えてもサーバには来ない（画面側のJSで表を差し替える）。
 */
@WebServlet("/ScoreCon")
public class ScoreCon extends HttpServlet {
	private static final long serialVersionUID = 1L;

	@Override
	protected void doGet(HttpServletRequest request, HttpServletResponse response)
			throws ServletException, IOException {

		scoreBO bo = new scoreBO();

		// 点を持たないゲーム（心理戦）は並べない。
		// 遊べなくするわけではなく、記録が無いゲームを表に出さないだけ
		ArrayList<GameJb> games = bo.scoreGames();
		ArrayList<LvJb> lvs = bo.lvs();
		ArrayList<ScoreJb> ranks = bo.find();

		// 読み込みに失敗した分だけ、画面に出す文をためる
		// （BO は失敗を null で返す。JSPに null を渡さないよう、ここで空リストに直す）
		StringBuilder err = new StringBuilder();

		if (games == null) {
			games = new ArrayList<GameJb>();
			err.append("ゲーム一覧を読み込めませんでした。");
		}
		if (lvs == null) {
			lvs = new ArrayList<LvJb>();
			err.append("難易度を読み込めませんでした。");
		}
		if (ranks == null) {
			ranks = new ArrayList<ScoreJb>();
			err.append("ランキングを読み込めませんでした。");
		}

		// ゲーム×難易度ごとに分けた形。JSPはここから "ゲームID-難易度ID" で引く
		HashMap<String, ArrayList<ScoreJb>> map = bo.group(ranks);

		request.setAttribute("games", games);
		request.setAttribute("lvs", lvs);
		request.setAttribute("ranks", map);

		if (err.length() > 0) {
			// JSPの data-fwd-msg の枠に入る → baseMove.js が通知に流す
			request.setAttribute("scoreError", err.toString());
		}

		//スコア画面
		String forwardPath = "WEB-INF/jsp/Score.jsp";
		RequestDispatcher dispatcher = request.getRequestDispatcher(forwardPath);
		dispatcher.forward(request, response);
	}

	@Override
	protected void doPost(HttpServletRequest request, HttpServletResponse response)
			throws ServletException, IOException {
		doGet(request, response);
	}

}
