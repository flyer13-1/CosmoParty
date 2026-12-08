package Servret;

/**
 * セッションに入れるものの名前を1か所にまとめたもの。
 *
 * 同じものを別のサーブレットが別の名前・別の形で入れると、あとで読む側が
 * 困る（難易度が "EASY" と 1 の2通りで入っていた、など）。入れる前に
 * ここを見て、同じ名前・同じ形で入れること。
 *
 * 【今セッションに入るもの】
 *   mode    String   "choice"（選択）/ "random"（ランダム）
 *                    モード選択はリンクで移動するだけでサーバに何も送らないので、
 *                    行き先のサーブレット（SelectGame / RandCon）が入れる。
 *                    リザルトの「次へ」でどちらへ戻すかの判断に使う
 *   lvId    Integer  難易度。level.id（score.level_id にそのまま入れる値）
 *                    ランダム → RandCon が入れる（5ゲーム共通）
 *                    選択     → StartGameCon が入れる（ゲームごと）
 *   lvName  String   難易度の名前（easy / normal / hard）。画面に出す用
 *   game    String   選んだゲームの呼び名（"RapidTap" など）
 *                    ※ game テーブルの id ではない。スコア保存のときに
 *                      id へ直す口がまだ無い（未解決）
 *
 * ※ Pごとの名前・色・コントローラの割り当ては、サーバではなくブラウザの
 *   sessionStorage（gamepadAPI）が持っている。混同しないこと。
 */
public final class Ses {

	/** 遊び方（String）。CHOICE か RANDOM */
	public static final String MODE = "mode";

	/** mode の値: 選択モード（ゲームを自分で選ぶ） */
	public static final String CHOICE = "choice";

	/** mode の値: ランダムモード（抽選で5ゲーム通し） */
	public static final String RANDOM = "random";

	/** 難易度のID（Integer）。level.id */
	public static final String LVID = "lvId";

	/** 難易度の名前（String）。level.name */
	public static final String LVNM = "lvName";

	/** 選んだゲームの呼び名（String） */
	public static final String GAME = "game";

	/** インスタンスは作らない（名前を置いておくだけのクラス） */
	private Ses() {
	}

}
