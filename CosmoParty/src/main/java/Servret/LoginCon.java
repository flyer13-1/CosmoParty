package Servret;

import java.io.IOException;
import java.io.PrintWriter;
import java.util.ArrayList;

import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import Model.LoginBO;
import Model.PlayerJb;

/**
 * ログイン。画面は返さず、JSONだけを返す（人数選択画面の中で使うため）。
 *
 * GET  /LoginCon
 *   名前の一覧。例: ["HIKARI","KAEDE","SORA"]
 *   読めなかったときは [] を返す（画面側はゲストだけで続ける）
 *
 * POST /LoginCon   name=プレイヤー名 & password=パスワード
 *   成功 {"ok":true,"name":"SORA","color":1}
 *   失敗 {"ok":false,"msg":"名前かパスワードが違います"}
 *
 * ※ トークンは発行していない。今は「ok が返ったら通す」という約束で動かす。
 *   後で絞めるときは、ここで発行して各画面で確かめる形に差し替える。
 *   そのため、このサーブレットは「誰がログイン済みか」を覚えていない。
 */
@WebServlet("/LoginCon")
public class LoginCon extends HttpServlet {
	private static final long serialVersionUID = 1L;

	/** JSONで返すときの型。文字化けを防ぐため charset を必ず付ける */
	private static final String JSON = "application/json; charset=UTF-8";

	/**
	 * JSONの文字列に入れてよい形に直す。
	 * ライブラリを入れていないので、必要な分だけ自前で持つ。
	 */
	private static String esc(String s) {
		if (s == null) {
			return "";
		}
		StringBuilder sb = new StringBuilder();
		for (int i = 0; i < s.length(); i++) {
			char c = s.charAt(i);
			switch (c) {
				case '"' -> sb.append("\\\"");
				case '\\' -> sb.append("\\\\");
				case '\n' -> sb.append("\\n");
				case '\r' -> sb.append("\\r");
				case '\t' -> sb.append("\\t");
				default -> {
					if (c < 0x20) {
						sb.append(String.format("\\u%04x", (int) c)); // 制御文字
					} else {
						sb.append(c);
					}
				}
			}
		}
		return sb.toString();
	}

	/**
	 * 名前の一覧を返す。
	 */
	@Override
	protected void doGet(HttpServletRequest request, HttpServletResponse response)
			throws ServletException, IOException {

		LoginBO bo = new LoginBO();
		ArrayList<String> names = bo.names();

		if (names == null) {
			// 読めなかった。画面側は空の一覧を受け取り、ゲストだけで続ける
			// （登録が0件のときと区別が付かないことは、画面側のコメントにも書いてある）
			names = new ArrayList<String>();
		}

		StringBuilder sb = new StringBuilder("[");
		for (int i = 0; i < names.size(); i++) {
			if (i > 0) {
				sb.append(",");
			}
			sb.append("\"").append(esc(names.get(i))).append("\"");
		}
		sb.append("]");

		response.setContentType(JSON);
		PrintWriter out = response.getWriter();
		out.print(sb);
		out.flush();
	}

	/**
	 * 名前とパスワードを照合する。
	 */
	@Override
	protected void doPost(HttpServletRequest request, HttpServletResponse response)
			throws ServletException, IOException {

		// 文字コード設定（名前に日本語が来ても化けないように）
		request.setCharacterEncoding("UTF-8");

		String name = request.getParameter("name");
		String pass = request.getParameter("password");

		LoginBO bo = new LoginBO();
		PlayerJb pl = bo.auth(name, pass);

		response.setContentType(JSON);
		PrintWriter out = response.getWriter();

		if (pl == null) {
			// どちらが違うかは返さない（総当たりの手がかりになるため）
			out.print("{\"ok\":false,\"msg\":\"名前かパスワードが違います\"}");
		} else {
			out.print("{\"ok\":true,\"name\":\"" + esc(pl.getName()) + "\",\"color\":" + pl.getColor() + "}");
		}
		out.flush();
	}

}
