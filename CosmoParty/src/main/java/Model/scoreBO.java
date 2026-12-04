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

	/**
	 * ランキングを全件返す（全ゲーム × 全難易度の上位10件）。
	 * 並びは ゲームID → 難易度ID → 順位 の昇順（SQLの ORDER BY のまま）。
	 */
	public ArrayList<ScoreJb> find() {
		scoreDAO dao = new scoreDAO();
		return dao.find();
	}

	/**
	 * ゲーム一覧を返す。画面の左に並べる順＝game.id の昇順。
	 */
	public ArrayList<GameJb> games() {
		game dao = new game();
		return dao.find();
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

		ArrayList<LvJb> list = lvs();
		if (list == null) {
			return null;
		}

		for (LvJb l : list) {
			if (l.getId() == n) {
				return l;
			}
		}
		return null;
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
