package Servret;

import java.io.IOException;

import jakarta.servlet.RequestDispatcher;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import Model.PlayerJb;
import Model.SignUpBO;

@WebServlet("/SignUp")
public class SignupCon extends HttpServlet {

	@Override
	protected void doGet(HttpServletRequest request, HttpServletResponse response)
			throws ServletException, IOException {
		//登録画面
		String forwardPath = "WEB-INF/jsp/SignUp.jsp";
		RequestDispatcher dispatcher = request.getRequestDispatcher(forwardPath);
		dispatcher.forward(request, response);
	}

	// 登録処理
    @Override
    protected void doPost(HttpServletRequest request,
                         HttpServletResponse response)
            throws ServletException, IOException {

        // 文字コード設定
        request.setCharacterEncoding("UTF-8");


        // ================================
        // フォームからデータ取得
        // ================================

        String name = request.getParameter("playerName");

        String pass = request.getParameter("password");

        String confirmPass = request.getParameter("confirmPassword");

        String colorStr = request.getParameter("color");


        // ================================
        // 入力チェック
        // ================================

        if(name == null || name.trim().isEmpty()) {

            request.setAttribute("nameError",
                    "プレイヤー名を入力してください");

            request.getRequestDispatcher("/WEB-INF/jsp/SignUp.jsp")
                   .forward(request, response);

            return;

        }


        // 桁数チェック (players.name は VARCHAR(30))
        if(name.trim().length() > 30) {

            request.setAttribute("nameError",
                    "プレイヤー名は30文字以内で入力してください");

            request.getRequestDispatcher("/WEB-INF/jsp/SignUp.jsp")
                   .forward(request, response);

            return;

        }


        if(pass == null || pass.isEmpty()) {

            request.setAttribute("passwordError",
                    "パスワードを入力してください");

            request.getRequestDispatcher("/WEB-INF/jsp/SignUp.jsp")
                   .forward(request, response);

            return;

        }


        // パスワード形式チェック
        // playersテーブルのCHECK制約と同じ条件。ここで弾かないとDB側で
        // 制約違反になり、原因の分かりにくいSQLExceptionになる。
        // ↑→↓← を N/E/S/W に変換した文字列が届く想定。
        if(!pass.matches("^[NESWABXY]{6,20}$")) {

            request.setAttribute("passwordError",
                    "パスワードは ↑→↓← と A/B/X/Y の組み合わせで6〜20文字にしてください");

            request.getRequestDispatcher("/WEB-INF/jsp/SignUp.jsp")
                   .forward(request, response);

            return;

        }


        // パスワード一致確認
        if(confirmPass == null || !pass.equals(confirmPass)) {

            request.setAttribute("passwordMatchError",
                    "パスワードが一致しません");

            request.getRequestDispatcher("/WEB-INF/jsp/SignUp.jsp")
                   .forward(request, response);

            return;

        }


        // カラー確認
        if(colorStr == null ) {

            request.setAttribute("colorError",
                    "カラーを選択してください");

            request.getRequestDispatcher("/WEB-INF/jsp/SignUp.jsp")
                   .forward(request, response);

            return;

        }


        int color;

        try {

            color = Integer.parseInt(colorStr);

        } catch(NumberFormatException e) {

            request.setAttribute("colorError",
                    "カラーの値が不正です");

            request.getRequestDispatcher("/WEB-INF/jsp/SignUp.jsp")
                   .forward(request, response);

            return;

        }


        // カラー番号の範囲確認
        if(color < 1 || color > 10) {

            request.setAttribute("colorError",
                    "カラーの値が不正です");

            request.getRequestDispatcher("/WEB-INF/jsp/SignUp.jsp")
                   .forward(request, response);

            return;

        }


        // ================================
        // PlayerJbに格納
        // ================================

        PlayerJb user = new PlayerJb();

        user.setName(name.trim());
        user.setPass(pass);
        user.setColor(color);


        // ================================
        // DB登録
        // ================================
        
        SignUpBO bo = new SignUpBO();
        final boolean result = bo.record(user);

        if(!result) {

            // 失敗を画面に出さないと、利用者もログを見ない限り原因が分からない。
            // 現状boolenanしか返らないので原因は特定できず、一番ありえる
            // プレイヤー名の重複を案内している。
            request.setAttribute("registerError",
                    "登録できませんでした。そのプレイヤー名は既に使われているかもしれません");

            request.getRequestDispatcher("/WEB-INF/jsp/SignUp.jsp")
                   .forward(request, response);

            return;

        }

        request.setAttribute("registerSuccess", "登録しました");

        request.getRequestDispatcher("/WEB-INF/jsp/SignUp.jsp")
        .forward(request, response);

    }

}
