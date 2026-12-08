package DAO;

import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;

import Model.LvJb;


public class lv extends base{

	// Model の BO から呼ぶので public（protected だと別パッケージから見えない）
	public ArrayList<LvJb> find() {
		ArrayList<LvJb> list = new ArrayList<LvJb>();

		try {
			connect();

			// 画面に並べる順を決めるので ORDER BY を書く（easy → normal → hard）。
			// モード選択とゲーム選択の難易度ボタンもこの順で描く
			final String sql = """
					SELECT * FROM level ORDER BY id
					""";

			PreparedStatement ps = con.prepareStatement(sql);

			//結果を取得
			ResultSet rs = ps.executeQuery();

			// 一覧を返すので全行回す (ifだと先頭1件しか取れない)
			while (rs.next()) {
				LvJb lv = new LvJb();
				lv.setId(rs.getInt("id"));
				lv.setName(rs.getString("name"));
				
				list.add(lv);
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
