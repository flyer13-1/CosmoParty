package Model;

/**
 * ランダムモードの抽選に出す「カード1枚ぶん」。
 *
 * RandCon が作って Rand.jsp に渡す。画面に出すためだけの入れ物で、
 * セッションには入らない（残すのは {@link RandJb} の方）。
 *
 * ・id   … game.id。遊んだあと「もう出たゲームか」を見るのに使う。
 *          DBの game テーブルに行が無ければ 0（その場合は除外できない）
 * ・name … 画面に出す名前。DBの game.name と同じ綴り
 * ・url  … 引かれたときの行き先（"/GTapCon" など。実在するサーブレット）
 * ・done … この通しでもう出たか。true のカードは抽選で選ばれない
 */
public class RandGameJb {

	private final int id;
	private final String name;
	private final String url;
	private final boolean done;

	public RandGameJb(int id, String name, String url, boolean done) {
		this.id = id;
		this.name = name;
		this.url = url;
		this.done = done;
	}

	public int getId() {
		return id;
	}

	public String getName() {
		return name;
	}

	public String getUrl() {
		return url;
	}

	public boolean isDone() {
		return done;
	}

}
