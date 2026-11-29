-- hype-gps
-- Run once on the server database. Safe to re-run: every statement skips what already exists.
CREATE TABLE IF NOT EXISTS `hype_gps_trackers` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `owner` VARCHAR(64) NOT NULL,
  `type` ENUM('vehicle','player') NOT NULL,
  `label` VARCHAR(24) NOT NULL,
  `plate` VARCHAR(16) NULL,
  `model` VARCHAR(32) NULL,
  `target` VARCHAR(64) NULL,
  `status` ENUM('active','lost','disabled') NOT NULL DEFAULT 'active',
  `blip` TINYINT(1) NOT NULL DEFAULT 1,
  `last_x` FLOAT NULL, `last_y` FLOAT NULL, `last_z` FLOAT NULL,
  `last_seen` TIMESTAMP NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `owner` (`owner`),
  KEY `plate` (`plate`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
