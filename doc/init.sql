-- =========================================================
-- CosmoParty DB初期設定
--
-- 実行方法: 管理者ユーザー(root等)でこのファイルをそのまま流す。
--           アプリユーザの実行権限は SELECT / INSERT / UPDATE / DELETE だけ。
-- =========================================================

CREATE DATABASE IF NOT EXISTS `cosmo_data`
	CHARACTER SET utf8mb4
	COLLATE utf8mb4_general_ci;

USE `cosmo_data`;


CREATE TABLE `game` (
	`id` INT(11) NOT NULL AUTO_INCREMENT,
	`name` VARCHAR(30) NOT NULL COLLATE 'utf8mb4_general_ci',
	PRIMARY KEY (`id`) USING BTREE,
	UNIQUE INDEX `uk_game_name` (`name`) USING BTREE
)
COLLATE='utf8mb4_general_ci'
ENGINE=InnoDB
AUTO_INCREMENT=1
;

CREATE TABLE `level` (
	`id` INT(11) NOT NULL AUTO_INCREMENT,
	`name` VARCHAR(20) NOT NULL COLLATE 'utf8mb4_general_ci',
	PRIMARY KEY (`id`) USING BTREE,
	UNIQUE INDEX `uk_level_name` (`name`) USING BTREE
)
COLLATE='utf8mb4_general_ci'
ENGINE=InnoDB
AUTO_INCREMENT=1
;

CREATE TABLE `players` (
	`name` VARCHAR(30) NOT NULL COLLATE 'utf8mb4_general_ci',
	`password` VARCHAR(20) NOT NULL COLLATE 'utf8mb4_general_ci',
	`color` TINYINT(3) UNSIGNED NOT NULL,
	PRIMARY KEY (`name`) USING BTREE,
	CONSTRAINT `chk_players_pw` CHECK (`name` = 'guest' or `password` regexp '(?-i)^[NESWABXY]{6,20}$')
)
COLLATE='utf8mb4_general_ci'
ENGINE=InnoDB
;

CREATE TABLE `score` (
	`id` INT(11) NOT NULL AUTO_INCREMENT,
	`game_id` INT(11) NOT NULL,
	`level_id` INT(11) NOT NULL,
	`score` INT(11) NOT NULL,
	`player` VARCHAR(30) NOT NULL DEFAULT 'guest' COLLATE 'utf8mb4_general_ci',
	`created_at` DATETIME NOT NULL DEFAULT current_timestamp(),
	PRIMARY KEY (`id`) USING BTREE,
	INDEX `idx_rank` (`game_id`, `level_id`, `score`) USING BTREE,
	INDEX `fk_score_level` (`level_id`) USING BTREE,
	INDEX `fk_score_player` (`player`) USING BTREE,
	CONSTRAINT `fk_score_game` FOREIGN KEY (`game_id`) REFERENCES `game` (`id`) ON UPDATE RESTRICT ON DELETE RESTRICT,
	CONSTRAINT `fk_score_level` FOREIGN KEY (`level_id`) REFERENCES `level` (`id`) ON UPDATE RESTRICT ON DELETE RESTRICT,
	CONSTRAINT `fk_score_player` FOREIGN KEY (`player`) REFERENCES `players` (`name`) ON UPDATE CASCADE ON DELETE RESTRICT
)
COLLATE='utf8mb4_general_ci'
ENGINE=InnoDB
;

CREATE TABLE `settings` (
	`name` VARCHAR(30) NOT NULL COLLATE 'utf8mb4_general_ci',
	`lang` VARCHAR(10) NOT NULL DEFAULT 'ja' COLLATE 'utf8mb4_general_ci',
	`vol` INT(11) NOT NULL DEFAULT '50',
	PRIMARY KEY (`name`) USING BTREE,
	CONSTRAINT `fk_settings_name` FOREIGN KEY (`name`) REFERENCES `players` (`name`) ON UPDATE CASCADE ON DELETE CASCADE
)
COLLATE='utf8mb4_general_ci'
ENGINE=InnoDB
;


-- 1. ゲスト用プレイヤー (score.player の DEFAULT 'guest' が参照するので最初に作る)
--    guestはログイン認証を通さずに遊ぶための行なので、パスワードは使わない。
--    password列が NOT NULL なので値を入れているだけのダミー。
--    (CHECK制約は name='guest' を除外してあるので、この行だけは形式を問われず通る)
--    color は 0（黒・blackAva.png）。ゲスト専用の番号で、登録画面の
--    選択肢（1〜10）には出さない。アバターの絵を必ず出せるように、
--    ゲストにも色を1つ持たせる決まりにしてある（doc/README.md）
--    ※ すでに作ってあるDBを直すときは
--      UPDATE players SET color = 0 WHERE name = 'guest';
INSERT INTO players (name, password, color) VALUES ('guest', '', 0);

-- 2. 設定 (guest にも設定を持たせる場合だけ。lang='ja', vol=50 の既定値が入る)
INSERT INTO settings (name) VALUES ('guest');

-- 3. 難易度 (名前は仮。実際に使う名前に直す)
INSERT INTO level (name) VALUES ('easy'), ('normal'), ('hard');

-- 4. ゲーム名 (画面が出来た5本。gameConf.md の残りは作ってから足す)
--    name は各ゲームのサーブレットが持っている文字列と同じにすること
--    (GTapCon / GMindCon / GChikinCon / GLuckCon / GFastCon)
--    ※ 心理戦は点が無いのでスコア表には出ない (scoreBO の NOSC) が、
--      行は要る。ランダムモードが「どのゲームが出たか」を game.id で
--      見分けているため (doc/randMode.md)
--    ※ 障害物避け (/GEscapeCon) はまだ画面が無いので入れない。
--      入れるとスコア表に中身の無い列が増える
--    ※ IGNORE にしてあるので、すでに作ってあるDBにこの5行だけ流しても
--      足りないゲームが足されるだけで済む (name が UNIQUE)。
--      ハイスコアの表はこの game テーブルがそのまま列になるので、
--      行が無いゲームは表に出てこない
INSERT IGNORE INTO game (name) VALUES
  ('連打'),
  ('心理戦'),
  ('チキンレース'),
  ('二者択一'),
  ('早打ち勝負');
