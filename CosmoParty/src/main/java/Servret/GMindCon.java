package Servret;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;

import jakarta.servlet.RequestDispatcher;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * Servlet implementation class GMindCon
 */
@WebServlet("/GMindCon")
public class GMindCon extends HttpServlet {
	private static final long serialVersionUID = 1L;
       
    /**
     * @see HttpServlet#HttpServlet()
     */
    public GMindCon() {
        super();
        // TODO Auto-generated constructor stub
    }

	/**
	 * @see HttpServlet#doGet(HttpServletRequest request, HttpServletResponse response)
	 */
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
			throws ServletException, IOException {
		// TODO Auto-generated method stub

		//心理戦画面
		String forwardPath = "WEB-INF/jsp/Mind.jsp";
		RequestDispatcher dispatcher = request.getRequestDispatcher(forwardPath);
		dispatcher.forward(request, response);
	}

    @Override
    protected void doPost(HttpServletRequest request,
                         HttpServletResponse response)
            throws ServletException, IOException {

        request.setCharacterEncoding("UTF-8");

        // 順位を受け取る
        List<Integer> rankings = new ArrayList<>();

        for (int i = 1; i <= 4; i++) {
            String value = request.getParameter("rank" + i);

            if (value != null) {
                rankings.add(Integer.parseInt(value));
            }
        }

        // リクエストスコープに順位を保存
        request.setAttribute("rankings", rankings);

        // リザルト画面へ転送
        request.getRequestDispatcher("WEB-INF/jsp/Result.jsp")
               .forward(request, response);
    }

}
