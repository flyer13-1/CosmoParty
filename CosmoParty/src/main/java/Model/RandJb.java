package Model;

import java.util.ArrayList;
import java.util.List;

/**
 * ランダムモードで遊んだ「1ゲームぶんの結果」。
 *
 * 持っているのは「どのゲームだったか」と「順位」だけ。点数は持たない。
 * 総合のポイントは着順から決まるので、AllResultCon が計算する。
 *
 * ・ゲームが終わるたびに ResultCon が1つ作って、セッションの
 *   {@link Servret.Ses#RSRS} のリストに足していく
 * ・リストの長さが「何ゲーム終わったか」になる
 *   （{@link Servret.Ses#RMAX} まで溜まったら総合結果へ行く）
 * ・ゲームは game.id で持つ。抽選（RandCon）が「もう出たゲームか」を
 *   見るのにも使う。名前の綴り違いで外れないようにIDで比べる
 *
 * ※ 点を持たない心理戦も game.id を送ってくる（score テーブルには残らない）。
 *   詳しくは doc/randMode.md の「ゲームの正体をサーバが知るために」
 */
public class RandJb {

	/** どのゲームだったか（game.id）。分からなければ 0 */
	private final int game;

	/** 1位から順のプレイヤー番号（1〜4） */
	private final ArrayList<Integer> ranks;

	/**
	 * @param game  game.id。分からないときは 0
	 * @param ranks 1位から順のプレイヤー番号。null なら空として扱う
	 */
	public RandJb(int game, List<Integer> ranks) {
		this.game = game;
		this.ranks = new ArrayList<Integer>();

		if (ranks != null) {
			this.ranks.addAll(ranks);
		}
	}

	/** どのゲームだったか（game.id）。分からなければ 0 */
	public int getGame() {
		return game;
	}

	/** 1位から順のプレイヤー番号 */
	public ArrayList<Integer> getRanks() {
		return ranks;
	}

	/**
	 * そのプレイヤーがこのゲームで何位だったか（1始まり）。
	 * このゲームに出ていなければ 0 を返す。
	 */
	public int place(int player) {
		return ranks.indexOf(Integer.valueOf(player)) + 1;
	}

}
