-- =========================================================
-- CosmoParty テストデータ（ハイスコア画面のプレビュー用）
--
-- 実行方法: init.sql を流したあとに、このファイルをそのまま流す。
--           何度流しても増えないように、先に自分が入れた分を消してから入れる。
--
-- ※ 本番のDBには流さないこと。消すときは末尾の「片付け」を流す。
-- =========================================================

USE `cosmo_data`;


-- =========================================================
-- 0. 前に流した分を片付ける（2回目以降の実行用）
--    score → settings → players の順。FKで参照されている側を後に消す
-- =========================================================
DELETE FROM `score`
 WHERE `player` IN ('SORA','HIKARI','KAEDE','RIKU','NAGI','TSUBASA');

DELETE FROM `settings`
 WHERE `name` IN ('SORA','HIKARI','KAEDE','RIKU','NAGI','TSUBASA');

DELETE FROM `players`
 WHERE `name` IN ('SORA','HIKARI','KAEDE','RIKU','NAGI','TSUBASA');


-- =========================================================
-- 1. ゲーム（init.sql は遊べる4本だけなので、残りも足す）
--    name は UNIQUE なので、すでにあれば IGNORE で飛ばされる
--    ※ 心理戦は点が無いのでスコア表には出ない（scoreBO の NOSC）。
--      障害物避けはまだ準備中なので、入れても中身が空の列になる
-- =========================================================
INSERT IGNORE INTO `game` (`name`) VALUES
  ('連打'),
  ('心理戦'),
  ('障害物避け'),
  ('チキンレース'),
  ('早打ち勝負'),
  ('二者択一');


-- =========================================================
-- 2. テスト用プレイヤー
--    password は players の CHECK 制約 ^[NESWABXY]{6,20}$ を通る形にしてある
--    （↑→↓← = N/E/S/W + A/B/X/Y の8文字種で6〜20文字）
-- =========================================================
INSERT INTO `players` (`name`, `password`, `color`) VALUES
  ('SORA',    'NESWAB',   1),
  ('HIKARI',  'NNEESSWW', 3),
  ('KAEDE',   'ABXYNE',   5),
  ('RIKU',    'WWSSAAXY', 7),
  ('NAGI',    'NEABXY',   9),
  ('TSUBASA', 'SSWWNNEE', 10);

INSERT INTO `settings` (`name`) VALUES
  ('SORA'), ('HIKARI'), ('KAEDE'), ('RIKU'), ('NAGI'), ('TSUBASA');


-- =========================================================
-- 3. スコア
--    ゲーム × 難易度 ごとに12件（上位10件が表に出て、11件目以降は切られる）
--    ・点数は乱数ではなく計算で出している（流すたびに同じ画面になるように）
--    ・プレイヤーは6人を順番に回す
--    ・日付は今日から過去にさかのぼる
--    ・「二者択一 × hard」だけ、わざと0件にしてある
--      → 「記録がありません。」の見た目を確認するため
-- =========================================================
INSERT INTO `score` (`game_id`, `level_id`, `score`, `player`, `created_at`)
SELECT
	g.id,
	l.id,
	(n.n * 37 + g.id * 101 + l.id * 7) % 900 + 100  AS score,
	p.name,
	DATE_SUB(NOW(), INTERVAL (n.n * 3 + g.id) DAY)  AS created_at
FROM `game` g
CROSS JOIN `level` l
CROSS JOIN (
	          SELECT  1 AS n UNION ALL SELECT  2 UNION ALL SELECT  3
	UNION ALL SELECT  4        UNION ALL SELECT  5 UNION ALL SELECT  6
	UNION ALL SELECT  7        UNION ALL SELECT  8 UNION ALL SELECT  9
	UNION ALL SELECT 10        UNION ALL SELECT 11 UNION ALL SELECT 12
) n
JOIN (
	-- テスト用プレイヤーに1〜6の番号を振る
	SELECT `name`, ROW_NUMBER() OVER (ORDER BY `name`) AS k
	  FROM `players`
	 WHERE `name` IN ('SORA','HIKARI','KAEDE','RIKU','NAGI','TSUBASA')
) p ON p.k = 1 + MOD(n.n + g.id + l.id, 6)
WHERE NOT (g.name = '二者択一' AND l.name = 'hard');


-- =========================================================
-- 確認用
-- =========================================================
-- SELECT g.name, l.name, COUNT(*) FROM score s
--   JOIN game g ON g.id = s.game_id
--   JOIN level l ON l.id = s.level_id
--  GROUP BY g.name, l.name ORDER BY g.id, l.id;


-- =========================================================
-- 片付け（テストデータを全部消すとき。上から順に流す）
-- =========================================================
-- DELETE FROM `score`    WHERE `player` IN ('SORA','HIKARI','KAEDE','RIKU','NAGI','TSUBASA');
-- DELETE FROM `settings` WHERE `name`   IN ('SORA','HIKARI','KAEDE','RIKU','NAGI','TSUBASA');
-- DELETE FROM `players`  WHERE `name`   IN ('SORA','HIKARI','KAEDE','RIKU','NAGI','TSUBASA');
-- DELETE FROM `game`     WHERE `name`   IN ('心理戦','障害物避け','チキンレース','早打ち勝負','二者択一');
