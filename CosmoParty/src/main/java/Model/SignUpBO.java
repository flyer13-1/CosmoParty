package Model;

import DAO.SignUpDAO;

public class SignUpBO {
	public boolean record(PlayerJb player) {
		SignUpDAO signUp = new SignUpDAO();
		final boolean result = signUp.insert(player);
		
		if(!result) {
			System.out.println("登録処理でエラー");
			return false;
		}
		
		return true;
	}

}
