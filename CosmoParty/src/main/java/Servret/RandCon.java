package Servret;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;

import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import Model.GameJb;
import Model.LvJb;
import Model.RandGameJb;
import Model.RandJb;
import Model.scoreBO;

/**
 * ランダムモードの抽選画面。
 *
 * モード選択から /RandCon?lv=難易度ID で来る。
 * 難易度は通しの全ゲーム共通なので、ここで一度セッションに入れて、
 * 終わるまでサーバ側で持ち回す（画面側に持たせない）。
 *
 * ・lv が付いていれば「通しの1ゲーム目」。DBにある id か突き合わせてから
 *   セッションに入れ、前の回の記録（点・出たゲーム）は捨てる
 * ・lv が無くても、セッションに入っていれば続き（2ゲーム目以降）として扱う
 * ・どちらも無ければ難易度が決まっていないので、モード選択へ戻す
 * ・もう Ses.RMAX ゲーム終わっているのに来たときは、総合結果へ送る
 *   （リザルトの「次へ」を押さずに戻ったときなど）
 *
 * 抽選の候補は下の GMS の5本。画面が無い障害物避けは入れていない。
 * 1回の通しで同じゲームは二度出さないので、セッションに溜まっている
 * game.id と見比べて「もう出た」印を付けてから画面に渡す。
 * 引くのは画面側（js/Rand.js）だが、候補を決めるのはここ。
 *
 * ※ セッションに入れる名前は Ses にまとめてある。難易度は level.id で持つ
 *   （選択モードの StartGameCon も同じ形で入れる）
 * ※ 全体の流れは doc/randMode.md
 */
@WebServlet("/RandCon")
public class RandCon extends HttpServlet {
	private static final long serialVersionUID = 1L;

	/**
	 * 抽選に出すゲーム。{ game.name, 行き先 } の順。
	 *
	 * ・name は game テーブルの綴りと同じにすること（IDを引くのに使う）
	 * ・行き先は実在するサーブレット（@WebServlet の値）
	 * ・画面がまだ無いゲーム（障害物避け＝/GEscapeCon）は入れない
	 */
	private static final String[][] GMS = {
			{ "連打", "/GTapCon" },
			{ "心理戦", "/GMindCon" },
			{ "チキンレース", "/GChikinCon" },
			{ "二者択一", "/GLuckCon" },
			{ "早打ち勝負", "/GFastCon" },
	};

	@Override
	protected void doGet(HttpServletRequest request, HttpServletResponse response)
			throws ServletException, IOException {

		HttpSession session = request.getSession();

		// ランダムモードで遊んでいることを覚えておく
		// （リザルトの「次へ」でこの画面に戻すのに使う）
		session.setAttribute(Ses.MODE, Ses.RANDOM);

		LvJb lv = new scoreBO().findLv(request.getParameter("lv"));

		if (lv != null) {
			// モード選択から来たとき（通しの1ゲーム目）。
			// 前の回の記録が残っていると点が足されてしまうので、ここで捨てる
			session.setAttribute(Ses.LVID, Integer.valueOf(lv.getId()));
			session.setAttribute(Ses.LVNM, lv.getName());

			session.removeAttribute(Ses.RSRS);
			session.removeAttribute(Ses.RNMS);
			session.removeAttribute(Ses.RCLS);

		} else if (session.getAttribute(Ses.LVID) == null) {
			// 難易度が決まっていない（直接開かれた / セッションが切れた）
			response.sendRedirect(request.getContextPath() + "/ModeCon");
			return;
		}

		// もう通しが終わっているなら、ここで引かせずに総合結果へ
		List<RandJb> done = series(session);

		if (done.size() >= Ses.RMAX) {
			response.sendRedirect(request.getContextPath() + "/AllResultCon");
			return;
		}

		// 画面に出す用。セッションの値をそのまま使う（1ゲーム目も続きも同じ）
		request.setAttribute("lvName", session.getAttribute(Ses.LVNM));

		// 何ゲーム目か（1始まり）と、通しの長さ
		request.setAttribute("randNo", Integer.valueOf(done.size() + 1));
		request.setAttribute("randMax", Integer.valueOf(Ses.RMAX));

		// 抽選のカード（もう出たゲームには印が付いている）
		request.setAttribute("games", cards(done, request));

		request.getRequestDispatcher("/WEB-INF/jsp/Rand.jsp").forward(request, response);
	}

	/**
	 * セッションに溜まっている通しの記録。無ければ空のリスト。
	 */
	private List<RandJb> series(HttpSession session) {
		Object o = session.getAttribute(Ses.RSRS);

		if (o instanceof List) {
			@SuppressWarnings("unchecked")
			List<RandJb> list = (List<RandJb>) o;
			return list;
		}

		return new ArrayList<RandJb>();
	}

	/**
	 * 抽選のカードを作る。GMS の5本に、DBの game.id と「もう出たか」を足す。
	 *
	 * ・IDは game テーブルから引く。行が無ければ 0 にする。
	 *   0 のゲームは「出たか」を見分けられないので二度出ることがある
	 *   （init.sql に名前が足りていないとき。起きたらログに出す）
	 * ・DBそのものが読めなかったときも、抽選は止めずに続ける。
	 *   ゲームはちゃんと遊べて、困るのは「同じゲームがもう一度出る」ことと
	 *   「記録が残らない」ことだけなので、画面に断ってから続ける
	 * ・引けるカードが1枚も無いことは無い（ここへ来るのは RMAX 未満のときだけで、
	 *   GMS は RMAX 本あるため）
	 */
	private ArrayList<RandGameJb> cards(List<RandJb> done, HttpServletRequest request) {
		// DBを読むのは1回だけにして、あとはその一覧から引く
		ArrayList<GameJb> all = new scoreBO().games();

		if (all == null) {
			// 読めなかった。全部「IDが分からない」扱いで続ける。
			// 黙って続けると「同じゲームが2回出た」ようにしか見えないので、
			// 画面にも断る（JSPの data-fwd-msg → baseMove.js が通知に流す）
			all = new ArrayList<GameJb>();

			request.setAttribute("randError",
					"ゲーム一覧を読み込めませんでした。記録は残らず、同じゲームがもう一度出ることがあります。");
		}

		ArrayList<RandGameJb> list = new ArrayList<RandGameJb>();

		for (String[] g : GMS) {
			int id = 0;

			for (GameJb row : all) {
				if (g[0].equals(row.getName())) {
					id = row.getId();
					break;
				}
			}

			if (id == 0) {
				System.out.println("ランダム: game テーブルに行がありません: " + g[0]
						+ "（doc/init.sql を確認）");
			}

			list.add(new RandGameJb(id, g[0], g[1], played(done, id)));
		}

		return list;
	}

	/**
	 * そのゲームが、この通しでもう出たか。
	 * ID が 0（DBに行が無い）ときは見分けられないので、出ていない扱いにする。
	 */
	private boolean played(List<RandJb> done, int id) {
		if (id == 0) {
			return false;
		}

		for (RandJb r : done) {
			if (r.getGame() == id) {
				return true;
			}
		}

		return false;
	}

}
