package Model;

import java.util.ArrayList;
import java.util.HashMap;

import DAO.game;
import DAO.lv;
import DAO.scoreDAO;

/**
 * この画面は「初回に全部取って、あとは画面側（JS）で切り替える」方式なので、
 * 1回の表示で ゲーム一覧 / 難易度一覧 / ランキング全件 の3つを渡す。
 */
public class scoreBO {

	/** 未ログインのときに score.player に入れる名前（init.sql で作ってある行） */
	private static final String GUEST = "guest";

	/**
	 * 点を持たないゲームの名前（game.name と同じ字で書く）。
	 *
	 * 心理戦は「誰が爆発したか」で順位を付けるゲームで、点が無い。
	 * ハイスコアに並べても中身が空の表になるだけなので、
	 *   ・スコア画面のゲーム一覧には出さない（scoreGames）
	 *   ・score テーブルにも入れない（save）
	 * ゲーム選択からは今までどおり遊べる（ここは記録の話だけ）。
	 *
	 * ※ 遊び方が変わって点が付くようになったら、ここから名前を消す。
	 *   DBの game テーブルからは消さないこと。score.game_id の
	 *   外部キーが外れて、過去の記録ごと消える
	 */
	private static final String[] NOSC = { "心理戦" };

	/**
	 * そのゲームが点を持つか（＝ハイスコアに並べるか）。
	 */
	public static boolean hasScore(String name) {
		if (name == null) {
			return false;
		}

		for (String s : NOSC) {
			if (s.equals(name)) {
				return false;
			}
		}

		return true;
	}

	/**
	 * ランキングを全件返す（全ゲーム × 全難易度の上位10件）。
	 * 並びは ゲームID → 難易度ID → 順位 の昇順（SQLの ORDER BY のまま）。
	 */
	public ArrayList<ScoreJb> find() {
		scoreDAO dao = new scoreDAO();
		return dao.find();
	}

	/**
	 * ゲーム一覧を返す。並びは game.id の昇順。
	 *
	 * DBに在る行をそのまま返す（id を引く用）。スコア画面に並べるのは
	 * 下の scoreGames() の方を使うこと。
	 */
	public ArrayList<GameJb> games() {
		game dao = new game();
		return dao.find();
	}

	/**
	 * スコア画面に並べるゲーム一覧。点を持たないゲーム（NOSC）を外して返す。
	 *
	 * 一覧から外すだけで、DBの game テーブルには手を付けない
	 * （消すと score.game_id の外部キーが外れる）。
	 */
	public ArrayList<GameJb> scoreGames() {
		ArrayList<GameJb> list = games();

		if (list == null) {
			return null;
		}

		ArrayList<GameJb> out = new ArrayList<GameJb>();

		for (GameJb g : list) {
			if (hasScore(g.getName())) {
				out.add(g);
			}
		}

		return out;
	}

	/**
	 * 難易度一覧を返す（easy / normal / hard）。
	 */
	public ArrayList<LvJb> lvs() {
		lv dao = new lv();
		return dao.find();
	}

	/**
	 * 画面から来た難易度の id を突き合わせて、その1件を返す。
	 * 数字でない・DBに無い・読めないときは null。
	 *
	 * 画面の値をそのままセッションに入れないために通す（URLやHTMLを
	 * 書き換えられても、DBに無い難易度は通らない）。
	 * モード選択（ランダム）とゲーム選択の両方から呼ぶので、ここに置く。
	 *
	 * @param id level.id を文字列で（リクエストパラメータのまま渡してよい）
	 */
	public LvJb findLv(String id) {
		if (id == null || id.isEmpty()) {
			return null;
		}

		int n;
		try {
			n = Integer.parseInt(id.trim());
		} catch (NumberFormatException e) {
			return null;
		}

		return findLv(n);
	}

	/**
	 * 難易度を level.id で1件返す。DBに無い・読めないときは null。
	 */
	public LvJb findLv(int id) {
		ArrayList<LvJb> list = lvs();
		if (list == null) {
			return null;
		}

		for (LvJb l : list) {
			if (l.getId() == id) {
				return l;
			}
		}
		return null;
	}

	/**
	 * ゲームを game.id で1件返す。DBに無い・読めないときは null。
	 *
	 * 画面から送られてきた id をそのまま score に入れないために通す。
	 * score.game_id は game.id への外部キーなので、無い id を入れると
	 * INSERT ごと失敗する。
	 */
	public GameJb findGame(int id) {
		ArrayList<GameJb> list = games();
		if (list == null) {
			return null;
		}

		for (GameJb g : list) {
			if (g.getId() == id) {
				return g;
			}
		}
		return null;
	}

	/**
	 * ゲームを game.name で1件返す。DBに無い・読めないときは null。
	 *
	 * 各ゲームの画面が「自分が何番のゲームか」を知るために使う
	 * （game.id を画面に直接書くと、DBを入れ直して id がずれたときに
	 *   別のゲームとして保存されてしまう）。
	 */
	public GameJb findGame(String name) {
		if (name == null || name.isEmpty()) {
			return null;
		}

		ArrayList<GameJb> list = games();
		if (list == null) {
			return null;
		}

		for (GameJb g : list) {
			if (name.equals(g.getName())) {
				return g;
			}
		}
		return null;
	}

	/**
	 * 1回ぶんの結果を score に入れる。入れられた件数を返す（0なら1件も入っていない）。
	 *
	 * 1人1行で入る。4人で遊べば4行。
	 * 点を持たないゲーム（心理戦など）は scores が全部 null になるので、
	 * 何も入らずに 0 が返る。
	 *
	 * 【入れる前に確かめること】外部キーが3本あるので、1つでも外れると
	 * その行の INSERT が落ちる。
	 *   gameId … game.id にあるか
	 *   lvId   … level.id にあるか
	 *   player … players.name にあるか。無ければ 'guest' に落とす
	 *            （'guest' の行は init.sql で最初に作ってある）
	 *
	 * @param gameId game.id
	 * @param lvId   level.id
	 * @param names  P番号で引く名前（names[1] が1P）。null やDBに無い名前は guest 扱い
	 * @param scores P番号で引く点数（scores[1] が1P）。null の人は入れない
	 */
	public int save(int gameId, int lvId, String[] names, Integer[] scores) {
		if (scores == null) {
			return 0;
		}

		// ゲームと難易度はDBに在るものか確かめる（画面の値を信用しない）
		GameJb g = findGame(gameId);

		if (g == null || findLv(lvId) == null) {
			return 0;
		}

		// 点を持たないゲーム（心理戦）は、点が送られてきても残さない
		if (!hasScore(g.getName())) {
			return 0;
		}

		// 登録されている名前の一覧（guest は入っていない）。
		// 読めなければ null → 全員 guest 扱いにする
		ArrayList<String> known = new LoginBO().names();

		scoreDAO dao = new scoreDAO();
		int done = 0;

		for (int p = 1; p < scores.length; p++) {
			Integer sc = scores[p];

			if (sc == null || sc.intValue() < 0) {
				continue; // その人は点を持っていない
			}

			String nm = (names != null && p < names.length) ? names[p] : null;

			// 登録されている名前のときだけその名前で入れる。
			// それ以外（未ログイン・知らない名前・空）は guest
			if (nm == null || known == null || !known.contains(nm)) {
				nm = GUEST;
			}

			ScoreJb row = new ScoreJb();
			row.setGameId(gameId);
			row.setLvId(lvId);
			row.setScore(sc.intValue());
			row.setPlayer(nm);

			if (dao.insert(row)) {
				done++;
			}
		}

		return done;
	}

	/**
	 * ランキング全件を「ゲーム×難易度」ごとに分けて返す。
	 * キーは "ゲームID-難易度ID"（例: "1-2"）。
	 *
	 * 画面は18個の表（6ゲーム × 3難易度）を一度に描くので、
	 * JSP が毎回リストを探し直さずに済むよう、ここで分けておく。
	 *
	 * @param list find() の結果。null なら空のMapを返す
	 */
	public HashMap<String, ArrayList<ScoreJb>> group(ArrayList<ScoreJb> list) {
		HashMap<String, ArrayList<ScoreJb>> map = new HashMap<String, ArrayList<ScoreJb>>();
		if (list == null) {
			return map;
		}

		for (ScoreJb s : list) {
			String key = key(s.getGameId(), s.getLvId());

			// そのゲーム×難易度の入れ物が無ければ作る
			ArrayList<ScoreJb> rows = map.get(key);
			if (rows == null) {
				rows = new ArrayList<ScoreJb>();
				map.put(key, rows);
			}
			rows.add(s); // 順位の昇順のまま入る
		}
		return map;
	}

	/**
	 * group() のキーの作り方。JSP 側もこの形で引くので、ここに1か所だけ置く。
	 */
	public static String key(int gameId, int lvId) {
		return gameId + "-" + lvId;
	}

}
