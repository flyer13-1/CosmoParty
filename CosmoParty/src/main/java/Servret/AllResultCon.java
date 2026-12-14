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
import Model.RandJb;
import Model.scoreBO;

/**
 * ランダムモードの総合結果。通し（Ses.RMAX ゲーム）が終わったら、
 * リザルトの「次へ」からここへ来る。
 *
 * 1ゲームごとの順位は、ゲームが終わるたびに ResultCon がセッションに
 * 溜めている（Ses.RSRS）。ここでやるのは
 *   1. 着順をポイントに直して、人ごとに合計する
 *   2. 合計の多い順に並べて総合順位を付ける
 *   3. 画面（AllResult.jsp）に渡す
 * の3つだけ。DBには何も残さない（点はゲームごとに ResultCon が残している）。
 *
 * 【配点】1位22 / 2位19 / 3位17 / 4位15
 *   1位と4位の差を7点に抑えてあるので、1位を取った回数だけでは総合が決まらない。
 *   5ゲームだと「1位3回＋4位2回（96）」が「2位5回（95）」をわずかに上回る。
 *   表と狙いは doc/gameConf.md の「シリーズpoint」と doc/randMode.md
 *
 * 【同点】①1位の回数 → ②2位の回数 で比べる。それでも同じなら同順位
 *   （例: 2位5回＝95点 と 1位2回・3位3回＝95点 は、1位の回数で後者が上）
 *
 * 通しの記録が無いのに開かれたら、遊ぶところからやり直してもらうので
 * モード選択へ戻す。
 */
@WebServlet("/AllResultCon")
public class AllResultCon extends HttpServlet {
	private static final long serialVersionUID = 1L;

	/** 最大人数。ResultCon と同じ */
	private static final int MAX = 4;

	/** 着順ごとのポイント。PT[0] が1位 */
	private static final int[] PT = { 22, 19, 17, 15 };

	@Override
	protected void doGet(HttpServletRequest request, HttpServletResponse response)
			throws ServletException, IOException {

		HttpSession session = request.getSession();
		List<RandJb> series = series(session);

		if (series.isEmpty()) {
			// 直接開かれた / セッションが切れた
			response.sendRedirect(request.getContextPath() + "/ModeCon");
			return;
		}

		// ---- 1. 人ごとに集める（添字はP番号。0は使わない） ----
		int[] pts = new int[MAX + 1]; // 合計ポイント
		int[] fst = new int[MAX + 1]; // 1位の回数
		int[] snd = new int[MAX + 1]; // 2位の回数
		boolean[] joined = new boolean[MAX + 1]; // 出場したか

		for (RandJb g : series) {
			ArrayList<Integer> ranks = g.getRanks();

			for (int i = 0; i < ranks.size(); i++) {
				int p = ranks.get(i).intValue();

				if (p < 1 || p > MAX) {
					continue; // 念のため（ResultCon が範囲を確かめているので来ない）
				}

				joined[p] = true;

				if (i < PT.length) {
					pts[p] += PT[i];
				}
				if (i == 0) {
					fst[p]++;
				}
				if (i == 1) {
					snd[p]++;
				}
			}
		}

		// ---- 2. 並べて総合順位を付ける ----
		ArrayList<Integer> order = order(joined, pts, fst, snd);
		Integer[] place = places(order, pts, fst, snd);

		// ---- 3. 画面へ渡す ----
		request.setAttribute("order", order); // 総合順の P番号
		request.setAttribute("place", place); // P番号で引く総合順位
		request.setAttribute("pts", pts); // P番号で引く合計ポイント
		request.setAttribute("series", series); // ゲームごとの順位（出た順）
		request.setAttribute("gameNames", names(series, request)); // その表示名（出た順）

		request.setAttribute("names", session.getAttribute(Ses.RNMS));
		request.setAttribute("cols", session.getAttribute(Ses.RCLS));
		request.setAttribute("lvName", session.getAttribute(Ses.LVNM));

		request.getRequestDispatcher("/WEB-INF/jsp/AllResult.jsp").forward(request, response);
	}

	/**
	 * POST で来ても同じ画面を出す（リザルトから form で来ることがあっても困らないように）。
	 */
	@Override
	protected void doPost(HttpServletRequest request, HttpServletResponse response)
			throws ServletException, IOException {

		doGet(request, response);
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
	 * 出場した人を、強い順（ポイント → 1位の回数 → 2位の回数）に並べる。
	 *
	 * 人数は最大4人なので、毎回いちばん強い人を選んで取り出す形で並べる
	 * （Comparator を作るより、何をしているかが読んで分かる）。
	 */
	private ArrayList<Integer> order(boolean[] joined, int[] pts, int[] fst, int[] snd) {
		ArrayList<Integer> rest = new ArrayList<Integer>();

		for (int p = 1; p <= MAX; p++) {
			if (joined[p]) {
				rest.add(Integer.valueOf(p));
			}
		}

		ArrayList<Integer> order = new ArrayList<Integer>();

		while (!rest.isEmpty()) {
			int best = 0; // rest の何番目がいちばん強いか

			for (int i = 1; i < rest.size(); i++) {
				int a = rest.get(i).intValue();
				int b = rest.get(best).intValue();

				if (cmp(a, b, pts, fst, snd) > 0) {
					best = i;
				}
			}

			order.add(rest.remove(best));
		}

		return order;
	}

	/**
	 * a が b より強いか。強ければ 1、弱ければ -1、全く同じなら 0。
	 *
	 * ポイント → 1位の回数 → 2位の回数 の順に比べる。
	 * 全部同じなら同順位にするので、ここでP番号は見ない
	 * （見てしまうと「同順位」が作れなくなる）。
	 */
	private int cmp(int a, int b, int[] pts, int[] fst, int[] snd) {
		if (pts[a] != pts[b]) {
			return (pts[a] > pts[b]) ? 1 : -1;
		}
		if (fst[a] != fst[b]) {
			return (fst[a] > fst[b]) ? 1 : -1;
		}
		if (snd[a] != snd[b]) {
			return (snd[a] > snd[b]) ? 1 : -1;
		}

		return 0;
	}

	/**
	 * 総合順位を付ける。前の人と全く同じ（cmp が 0）なら同順位、
	 * 違えば「そこまでに並んだ人数＋1」位。
	 *
	 * 例: 1位・1位・3位・4位（2人が同点のときは3位が飛ぶ）
	 */
	private Integer[] places(ArrayList<Integer> order, int[] pts, int[] fst, int[] snd) {
		Integer[] place = new Integer[MAX + 1];

		for (int i = 0; i < order.size(); i++) {
			int p = order.get(i).intValue();

			if (i == 0) {
				place[p] = Integer.valueOf(1);
				continue;
			}

			int prev = order.get(i - 1).intValue();

			place[p] = (cmp(p, prev, pts, fst, snd) == 0)
					? place[prev]
					: Integer.valueOf(i + 1);
		}

		return place;
	}

	/**
	 * ゲームごとの表示名（出た順）。game.id から game テーブルの名前を引く。
	 *
	 * ・IDが 0（ゲームが game を送っていない）や、行が消えているときは
	 *   「◯ゲーム目」とだけ出せるように null を入れる
	 * ・DBを読むのは1回だけにして、あとはその一覧から引く
	 * ・DBが読めなかったときも画面は出す。順位とポイントはセッションが持って
	 *   いるので、欠けるのはゲーム名だけ。画面に断ってから続ける
	 */
	private ArrayList<String> names(List<RandJb> series, HttpServletRequest request) {
		ArrayList<GameJb> all = new scoreBO().games();

		if (all == null) {
			// 読めなかった。名前は全部 null（「◯ゲーム目」だけ）になる
			// （JSPの data-fwd-msg → baseMove.js が通知に流す）
			all = new ArrayList<GameJb>();

			request.setAttribute("allError",
					"ゲーム名を読み込めませんでした。順位とポイントはそのまま出しています。");
		}

		ArrayList<String> list = new ArrayList<String>();

		for (RandJb g : series) {
			String nm = null;

			for (GameJb row : all) {
				if (row.getId() == g.getGame()) {
					nm = row.getName();
					break;
				}
			}

			list.add(nm);
		}

		return list;
	}

}
