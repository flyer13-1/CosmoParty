package Servret;

import java.io.IOException;

import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

@WebServlet("/StartGame")
public class StartGameCon extends HttpServlet {

    @Override
    protected void doPost(HttpServletRequest request,
                          HttpServletResponse response)
            throws ServletException, IOException {

        request.setCharacterEncoding("UTF-8");

        // ゲーム名と難易度を取得
        String game = request.getParameter("game");
        String difficulty = request.getParameter("difficulty");

        // 不正な値をチェック
        if (game == null || difficulty == null) {
            response.sendError(HttpServletResponse.SC_BAD_REQUEST);
            return;
        }

        if (!difficulty.equals("EASY")
                && !difficulty.equals("NORMAL")
                && !difficulty.equals("HARD")) {
            response.sendError(HttpServletResponse.SC_BAD_REQUEST);
            return;
        }

        // セッションスコープに保存
        HttpSession session = request.getSession();

        session.setAttribute("difficulty", difficulty);
        session.setAttribute("selectedGame", game);

        // ゲームごとの遷移先
        String destination;

        switch (game) {

            case "Mind":
                destination = "/GMindCon";
                break;

            case "RapidTap":
                destination = "/RapidTapCon";
                break;

            case "Obstacle":
                destination = "/ObstacleCon";
                break;

            case "ChickenRace":
                destination = "/ChickenRaceCon";
                break;

            case "QuickDraw":
                destination = "/QuickDrawCon";
                break;

            case "ChoiceGame":
                destination = "/ChoiceGameCon";
                break;

            default:
                response.sendError(
                    HttpServletResponse.SC_BAD_REQUEST
                );
                return;
        }

        System.out.println("test");
        // ゲームのControllerへ遷移
        response.sendRedirect(
            request.getContextPath() + destination
        );
    }
}
