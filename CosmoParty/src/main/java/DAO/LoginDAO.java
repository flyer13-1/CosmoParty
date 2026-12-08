package DAO;

import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;

/**
 * ログイン画面で使う、プレイヤー名の一覧を取るだけのDAO。
 *
 * 認証そのものは SignUpDAO.find() に既にあるので、こちらには書かない
 * （同じSQLを2か所に持つと、片方だけ直したときに食い違うため）。
 */
public class LoginDAO extends base {

	/**
	 * 名前の一覧を返す（名前だけ。パスワードは取らない）。
	 * ・guest は画面側が先頭に足すので、ここでは外す
	 * ・並びは名前順。一覧に出す順をDB任せにしない
	 * ・読めなければ null（呼び出し側が失敗と分かるように）
	 */
	public ArrayList<String> names() {
		ArrayList<String> list = new ArrayList<String>();

		try {
			connect();

			final String sql = """
					SELECT name FROM players
						WHERE name <> 'guest'
						ORDER BY name
					""";

			PreparedStatement ps = con.prepareStatement(sql);

			//結果を取得
			ResultSet rs = ps.executeQuery();

			// 一覧を返すので全行回す (ifだと先頭1件しか取れない)
			while (rs.next()) {
				list.add(rs.getString("name"));
			}

		} catch (SQLException e) {
			System.out.println("SQL関係のエラーです");
			e.printStackTrace();
			list = null;

		} catch (ClassNotFoundException e) {
			System.out.println("クラス指定を間違えています。");
			e.printStackTrace();
			list = null;
		} finally {

			try {
				this.disConnect();
			} catch (SQLException e) {
				e.printStackTrace();
			}

		}

		return list;
	}
}
