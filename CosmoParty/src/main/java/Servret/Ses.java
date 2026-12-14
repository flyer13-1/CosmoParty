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
 *   saveOk  Boolean  結果を1回だけ保存してよい印。ゲームの画面を出すときに
 *                    そのゲームのサーブレットが入れ、ResultCon が保存の
 *                    ときに取り除く。リザルトの読み直し（F5）で同じ結果が
 *                    二重に入るのを止めるためだけに使う
 *
 *   【ランダムモードの通し（RMAX ゲーム）だけで使うもの】
 *   randSeries ArrayList&lt;RandJb&gt;  1ゲームごとの「ゲームID＋順位」。終わるたびに
 *                                ResultCon が足す。長さ＝終わったゲーム数。
 *                                RMAX まで溜まったら総合結果へ。
 *                                抽選が「もう出たゲームか」を見るのにも使う
 *   randNames  String[]         Pごとの名前。総合結果に出すため、最後のゲームのぶんを持つ
 *   randCols   Integer[]        Pごとのアバターカラー番号。同じく総合結果に出すため
 *   ※ この3つは通しの初め（RandCon に lv が付いて来たとき）に捨てる。
 *     残っていると前の回の点が足されてしまう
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

	/**
	 * 「結果を1回だけ保存してよい」印（Boolean）。
	 *
	 * ゲームの画面を出すときに、そのゲームのサーブレットが入れる。
	 * ResultCon は score に残すときにこれを取り除く（1回で使い切る）。
	 *
	 * リザルトで画面を読み直す（F5）と同じ結果がもう一度 POST されるが、
	 * そのときは印が無いので2件目は入らない。遊び直せばゲームの画面を
	 * もう一度通るので、印も立ち直る。
	 */
	public static final String SVOK = "saveOk";

	/**
	 * ランダムモードで通すゲーム数。これだけ終わったら総合結果の画面へ行く。
	 *
	 * 遊べるゲームが5本で、1回の通しで同じゲームは二度出さないので、
	 * 5 なら「5本を全部1回ずつ」になる。
	 * ここを変えれば通しの長さが変わる（画面の「◯ゲーム目」も付いてくる）。
	 * ただし抽選の候補（RandCon の GMS）より大きくすると、引けるゲームが
	 * 無くなって最後まで進めない
	 */
	public static final int RMAX = 5;

	/** ランダムモードの1ゲームごとの順位（ArrayList&lt;Model.RandJb&gt;） */
	public static final String RSRS = "randSeries";

	/** ランダムモードのPごとの名前（String[]）。総合結果に出す */
	public static final String RNMS = "randNames";

	/** ランダムモードのPごとのアバターカラー番号（Integer[]）。総合結果に出す */
	public static final String RCLS = "randCols";

	/** インスタンスは作らない（名前を置いておくだけのクラス） */
	private Ses() {
	}

}
