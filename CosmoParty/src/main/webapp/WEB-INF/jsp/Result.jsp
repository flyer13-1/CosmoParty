<%@ page language="java" contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
    <%@ page import="java.util.List" %>

        <% List<Integer> rankings =
            (List<Integer>) request.getAttribute("rankings");
                %>
                <!DOCTYPE html>
                <html lang="ja">

                <head>
                    <meta charset="UTF-8">
                    <title>リザルト</title>
                    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/Result.css">
                </head>

                <body>

                    <div class="result-screen">

                        <!-- タイトル -->
                        <div class="title-area">
                            <h1>スコア</h1>
                        </div>

                        <!-- 順位表示 -->
                        <div class="ranking-area">

                            <% String[] colors={ "avatar-blue" , "avatar-green" , "avatar-purple" , "avatar-orange" };
                                if (rankings !=null) { for (int i=0; i < rankings.size(); i++) { int
                                playerNumber=rankings.get(i); %>

                                <div class="player">

                                    <h2>
                                        <%= i + 1 %>位
                                    </h2>

                                    <div class="avatar <%= colors[playerNumber - 1] %>">
                                        <div class="avatar-head"></div>
                                        <div class="avatar-body"></div>
                                    </div>

                                    <!-- プレイヤー番号 -->
                                    <div class="score-box">
                                        <%= playerNumber %>P
                                    </div>

                                </div>

                                <% } } %>

                        </div>

                        <!-- 次へボタン -->
                        <div class="next-area">
                            <button class="next-button">
                                <span>次へ</span>
                                <span class="controller-button">A</span>
                            </button>
                        </div>

                    </div>

                </body>

                </html>