package Model;

import java.util.ArrayList;

import DAO.LoginDAO;
import DAO.SignUpDAO;

/**
 * ログインのBO。
 *
 * ・名前の一覧は LoginDAO
 * ・認証は SignUpDAO.find() を使い回す（登録のときと同じ players の検索なので、
 *   SQLを2か所に持たない）
 *
 * 失敗は null で返す（DAO の作りに合わせる）。
 */
public class LoginBO {

	/**
	 * ログイン画面の一覧に出す名前。読めなければ null。
	 */
	public ArrayList<String> names() {
		LoginDAO dao = new LoginDAO();
		return dao.names();
	}

	/**
	 * 名前とパスワードが合っていれば、その人の情報（名前と色）を返す。
	 * 合っていなければ null。
	 *
	 * ※ パスワードは照合に渡すだけで、返り値には入らない（PlayerJb の pass は
	 *    DAO 側で詰めていない）。ログの出力にも使わないこと。
	 */
	public PlayerJb auth(String name, String pass) {
		if (name == null || name.isEmpty() || pass == null || pass.isEmpty()) {
			return null;
		}

		PlayerJb in = new PlayerJb();
		in.setName(name);
		in.setPass(pass);

		SignUpDAO dao = new SignUpDAO();
		return dao.find(in);
	}

}
