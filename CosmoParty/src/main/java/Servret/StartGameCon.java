package Servret;

import java.io.IOException;

import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import Model.LvJb;
import Model.scoreBO;

@WebServlet("/StartGame")
public class StartGameCon extends HttpServlet {

    @Override
    protected void doPost(HttpServletRequest request,
                          HttpServletResponse response)
            throws ServletException, IOException {

        request.setCharacterEncoding("UTF-8");

        // ゲーム名と難易度を取得
        // difficulty は level.id（画面が level テーブルから描いている）
        String game = request.getParameter("game");
        String difficulty = request.getParameter("difficulty");

        // 不正な値をチェック
        if (game == null) {
            response.sendError(HttpServletResponse.SC_BAD_REQUEST);
            return;
        }

        // 難易度は DB にある id か突き合わせる（画面の値をそのまま信用しない）
        LvJb lv = new scoreBO().findLv(difficulty);

        if (lv == null) {
            response.sendError(HttpServletResponse.SC_BAD_REQUEST);
            return;
        }

        // セッションスコープに保存
        // ※ 名前と形は Ses にまとめてある。難易度は level.id で持つ
        //   （ランダムモードの RandCon も同じ形で入れる）
        HttpSession session = request.getSession();

        session.setAttribute(Ses.LVID, Integer.valueOf(lv.getId()));
        session.setAttribute(Ses.LVNM, lv.getName());
        session.setAttribute(Ses.GAME, game);

        // ゲームごとの遷移先
        // ※ 実在するサーブレット（@WebServlet の値）に合わせてある。
        //   画面があるのは /GMindCon（Mind.jsp）・/GTapCon（GTap.jsp）・
        //   /GChikinCon（GChikin.jsp）・/GLuckCon（GLuck.jsp）・
        //   /GFastCon（GFast.jsp）の5本で、
        //   残り1本（障害物避け）はまだ画面が無いので、ここでは受けない。
        //   /RandCon はモード選択の「ランダム」用なので、ここには出てこない。
        String destination;

        switch (game) {

            case "Mind": // 心理戦
                destination = "/GMindCon";
                break;

            case "RapidTap": // 連打
                destination = "/GTapCon";
                break;

            // 障害物避け（Obstacle）はまだ画面が無いので受けない。
            // ゲーム選択の画面もボタンを disabled にしてあるが、ここを開けて
            // おくと「Served at: …」のひな形へ飛べてしまうため、default の
            // 400 に落とす。作ったら下の2行を戻すだけでよい
            //   case "Obstacle": // 障害物避け
            //       destination = "/GEscapeCon";
            //       break;

            case "ChickenRace": // チキンレース
                destination = "/GChikinCon";
                break;

            case "QuickDraw": // 早打ち勝負
                destination = "/GFastCon";
                break;

            case "ChoiceGame": // 二者択一
                destination = "/GLuckCon";
                break;

            default:
                response.sendError(
                    HttpServletResponse.SC_BAD_REQUEST
                );
                return;
        }

        // ゲームのControllerへ遷移
        response.sendRedirect(
            request.getContextPath() + destination
        );
    }
}
