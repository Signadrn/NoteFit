-- ============================================
-- TrackingSehat Database Schema
-- Jalankan file ini di phpMyAdmin atau MySQL CLI
-- ============================================

CREATE DATABASE IF NOT EXISTS trackingsehat
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE trackingsehat;

-- ============================================
-- Tabel: users
-- ============================================
CREATE TABLE IF NOT EXISTS users (
  id            VARCHAR(36)  NOT NULL PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  gender        ENUM('male', 'female') NOT NULL DEFAULT 'male',
  birth_date    DATE         NOT NULL DEFAULT '2000-01-01',
  weight_kg     DECIMAL(5,2) NOT NULL DEFAULT 70.00,
  height_cm     DECIMAL(5,2) NOT NULL DEFAULT 170.00,
  calorie_target INT         NOT NULL DEFAULT 2000,
  water_target_ml INT        NOT NULL DEFAULT 2500,
  created_at    BIGINT       NOT NULL,
  updated_at    BIGINT       NOT NULL
) ENGINE=InnoDB;

-- ============================================
-- Tabel: nutrition_logs
-- Satu baris = satu sesi makan (sarapan, dll)
-- ============================================
CREATE TABLE IF NOT EXISTS nutrition_logs (
  id              VARCHAR(36) NOT NULL PRIMARY KEY,
  user_id         VARCHAR(36) NOT NULL,
  log_date        DATE        NOT NULL,
  meal_type       ENUM('breakfast', 'lunch', 'dinner', 'snack') NOT NULL,
  total_calories  INT         NOT NULL DEFAULT 0,
  total_protein_g DECIMAL(6,2) NOT NULL DEFAULT 0,
  total_carb_g    DECIMAL(6,2) NOT NULL DEFAULT 0,
  total_fat_g     DECIMAL(6,2) NOT NULL DEFAULT 0,
  created_at      BIGINT      NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY uq_user_meal_date (user_id, log_date, meal_type)
) ENGINE=InnoDB;

-- ============================================
-- Tabel: nutrition_log_items
-- Item makanan di dalam satu sesi makan
-- ============================================
CREATE TABLE IF NOT EXISTS nutrition_log_items (
  id               VARCHAR(36)  NOT NULL PRIMARY KEY,
  nutrition_log_id VARCHAR(36)  NOT NULL,
  food_item_id     VARCHAR(100) NOT NULL,
  food_name        VARCHAR(200) NOT NULL,
  quantity_g       DECIMAL(7,2) NOT NULL DEFAULT 100,
  calories         INT          NOT NULL DEFAULT 0,
  protein_g        DECIMAL(6,2) NOT NULL DEFAULT 0,
  carb_g           DECIMAL(6,2) NOT NULL DEFAULT 0,
  fat_g            DECIMAL(6,2) NOT NULL DEFAULT 0,
  FOREIGN KEY (nutrition_log_id) REFERENCES nutrition_logs(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================
-- Tabel: hydration_logs
-- Log minum harian
-- ============================================
CREATE TABLE IF NOT EXISTS hydration_logs (
  id         VARCHAR(36) NOT NULL PRIMARY KEY,
  user_id    VARCHAR(36) NOT NULL,
  log_date   DATE        NOT NULL,
  total_ml   INT         NOT NULL DEFAULT 0,
  entries    JSON        NOT NULL DEFAULT (JSON_ARRAY()),
  created_at BIGINT      NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY uq_user_hydration_date (user_id, log_date)
) ENGINE=InnoDB;

-- ============================================
-- Tabel: exercises
-- Log olahraga harian
-- ============================================
CREATE TABLE IF NOT EXISTS exercises (
  id              VARCHAR(36)  NOT NULL PRIMARY KEY,
  user_id         VARCHAR(36)  NOT NULL,
  log_date        DATE         NOT NULL,
  activity_name   VARCHAR(150) NOT NULL,
  met_value       DECIMAL(5,2) NOT NULL DEFAULT 1.0,
  duration_min    INT          NOT NULL DEFAULT 0,
  calories_burned INT          NOT NULL DEFAULT 0,
  notes           TEXT,
  created_at      BIGINT       NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================
-- Tabel: blood_donations
-- Riwayat donor darah
-- ============================================
CREATE TABLE IF NOT EXISTS blood_donations (
  id                 VARCHAR(36)  NOT NULL PRIMARY KEY,
  user_id            VARCHAR(36)  NOT NULL,
  donation_date      DATE         NOT NULL,
  location_name      VARCHAR(200) NOT NULL,
  blood_type         VARCHAR(5)   NOT NULL,
  hemoglobin_level   DECIMAL(4,1),
  volume_ml          INT          NOT NULL DEFAULT 350,
  next_eligible_date DATE         NOT NULL,
  notes              TEXT,
  created_at         BIGINT       NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;
