-- Atheer (أثير) — MySQL 8.0 Production Schema
-- Character Set: utf8mb4 for full Arabic (RTL) + English (LTR) + Emoji support

CREATE DATABASE IF NOT EXISTS atheer_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE atheer_db;

CREATE TABLE IF NOT EXISTS countries (
  code CHAR(2) PRIMARY KEY,
  name_ar VARCHAR(120) NOT NULL,
  name_en VARCHAR(120) NOT NULL,
  currency CHAR(3) NOT NULL,
  ad_license_required TINYINT(1) NOT NULL DEFAULT 1,
  escrow_hold_days INT NOT NULL DEFAULT 3,
  commission_bps INT NOT NULL DEFAULT 1200,
  buyer_fee_bps INT NOT NULL DEFAULT 350,
  provider_key VARCHAR(120) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(64) PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  name_ar VARCHAR(180) NOT NULL,
  name_en VARCHAR(180) NOT NULL,
  role ENUM('company_owner', 'influencer', 'admin_super') NOT NULL,
  avatar_url VARCHAR(512) NULL,
  password_hash VARCHAR(255) NOT NULL,
  influencer_id VARCHAR(64) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS influencers (
  id VARCHAR(64) PRIMARY KEY,
  name_ar VARCHAR(180) NOT NULL,
  name_en VARCHAR(180) NOT NULL,
  country_code CHAR(2) NOT NULL,
  city_ar VARCHAR(120) NOT NULL,
  city_en VARCHAR(120) NOT NULL,
  languages_json JSON NOT NULL,
  category_ar VARCHAR(160) NOT NULL,
  category_en VARCHAR(160) NOT NULL,
  followers_total BIGINT NOT NULL DEFAULT 0,
  rating VARCHAR(16) NOT NULL DEFAULT '4.9',
  profile_status ENUM('pending', 'approved', 'rejected', 'flagged') NOT NULL DEFAULT 'pending',
  kyc_verified TINYINT(1) NOT NULL DEFAULT 0,
  licenses_json JSON NOT NULL,
  license_number VARCHAR(120) NULL,
  portrait_url VARCHAR(512) NOT NULL,
  CONSTRAINT fk_influencers_country FOREIGN KEY (country_code) REFERENCES countries(code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS social_accounts (
  id VARCHAR(64) PRIMARY KEY,
  influencer_id VARCHAR(64) NOT NULL,
  platform ENUM('instagram', 'tiktok', 'snapchat', 'youtube', 'x') NOT NULL,
  handle VARCHAR(160) NOT NULL,
  followers BIGINT NOT NULL DEFAULT 0,
  verified TINYINT(1) NOT NULL DEFAULT 0,
  CONSTRAINT fk_social_influencer FOREIGN KEY (influencer_id) REFERENCES influencers(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS influencer_photos (
  id VARCHAR(64) PRIMARY KEY,
  influencer_id VARCHAR(64) NOT NULL,
  url VARCHAR(512) NOT NULL,
  status ENUM('pending', 'approved', 'rejected', 'flagged') NOT NULL DEFAULT 'pending',
  CONSTRAINT fk_photos_influencer FOREIGN KEY (influencer_id) REFERENCES influencers(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ad_services (
  id VARCHAR(64) PRIMARY KEY,
  influencer_id VARCHAR(64) NOT NULL,
  title_ar VARCHAR(220) NOT NULL,
  title_en VARCHAR(220) NOT NULL,
  platform ENUM('instagram', 'tiktok', 'snapchat', 'youtube', 'x') NOT NULL,
  ad_format_ar VARCHAR(180) NOT NULL,
  ad_format_en VARCHAR(180) NOT NULL,
  price_minor BIGINT NOT NULL,
  revisions_included INT NOT NULL DEFAULT 1,
  requires_draft TINYINT(1) NOT NULL DEFAULT 1,
  retention_hours INT NOT NULL DEFAULT 24,
  CONSTRAINT fk_services_influencer FOREIGN KEY (influencer_id) REFERENCES influencers(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS calendar_slots (
  id VARCHAR(64) PRIMARY KEY,
  influencer_id VARCHAR(64) NOT NULL,
  date_utc VARCHAR(32) NOT NULL,
  window_utc VARCHAR(64) NOT NULL,
  capacity INT NOT NULL DEFAULT 1,
  booked_count INT NOT NULL DEFAULT 0,
  CONSTRAINT fk_slots_influencer FOREIGN KEY (influencer_id) REFERENCES influencers(id) ON DELETE CASCADE,
  CONSTRAINT chk_slot_capacity CHECK (booked_count >= 0 AND booked_count <= capacity)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bookings (
  id VARCHAR(64) PRIMARY KEY,
  booking_number VARCHAR(64) NOT NULL UNIQUE,
  influencer_id VARCHAR(64) NOT NULL,
  influencer_name_ar VARCHAR(180) NOT NULL,
  influencer_name_en VARCHAR(180) NOT NULL,
  company_name VARCHAR(180) NOT NULL,
  service_title_ar VARCHAR(220) NOT NULL,
  service_title_en VARCHAR(220) NOT NULL,
  target_country_code CHAR(2) NOT NULL,
  slot_id VARCHAR(64) NULL,
  slot_date_utc VARCHAR(64) NOT NULL,
  status VARCHAR(40) NOT NULL,
  service_price_minor BIGINT NOT NULL,
  commission_bps INT NOT NULL,
  buyer_fee_bps INT NOT NULL,
  requires_draft TINYINT(1) NOT NULL DEFAULT 1,
  revisions_allowed INT NOT NULL DEFAULT 1,
  revisions_used INT NOT NULL DEFAULT 0,
  brief_text TEXT NOT NULL,
  draft_caption TEXT NULL,
  proof_url VARCHAR(512) NULL,
  deadline_label_ar VARCHAR(180) NOT NULL,
  deadline_label_en VARCHAR(180) NOT NULL,
  created_at_utc VARCHAR(64) NOT NULL,
  INDEX idx_bookings_status (status),
  INDEX idx_bookings_influencer (influencer_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS chat_messages (
  id VARCHAR(64) PRIMARY KEY,
  booking_number VARCHAR(64) NOT NULL,
  sender_name_ar VARCHAR(180) NOT NULL,
  sender_name_en VARCHAR(180) NOT NULL,
  sender_type ENUM('company', 'influencer') NOT NULL,
  raw_body TEXT NOT NULL,
  timestamp_utc VARCHAR(64) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS disputes (
  id VARCHAR(64) PRIMARY KEY,
  booking_number VARCHAR(64) NOT NULL,
  company_name VARCHAR(180) NOT NULL,
  influencer_name_ar VARCHAR(180) NOT NULL,
  influencer_name_en VARCHAR(180) NOT NULL,
  amount_frozen_minor BIGINT NOT NULL,
  reason_ar TEXT NOT NULL,
  reason_en TEXT NOT NULL,
  evidence_deadline_utc VARCHAR(64) NOT NULL,
  resolution_deadline_utc VARCHAR(64) NOT NULL,
  decided_by_support VARCHAR(160) NULL,
  decision_outcome VARCHAR(255) NULL,
  payout_executed_by_finance VARCHAR(160) NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ledger_entries (
  id VARCHAR(64) PRIMARY KEY,
  idempotency_key VARCHAR(128) NOT NULL UNIQUE,
  booking_number VARCHAR(64) NOT NULL,
  account_code VARCHAR(64) NOT NULL,
  direction ENUM('debit', 'credit') NOT NULL,
  amount_minor BIGINT NOT NULL,
  description_ar VARCHAR(255) NOT NULL,
  description_en VARCHAR(255) NOT NULL,
  created_at_utc VARCHAR(64) NOT NULL,
  INDEX idx_ledger_booking (booking_number)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS notifications (
  id VARCHAR(64) PRIMARY KEY,
  target_role VARCHAR(40) NOT NULL,
  type VARCHAR(40) NOT NULL,
  title_ar VARCHAR(220) NOT NULL,
  title_en VARCHAR(220) NOT NULL,
  body_ar TEXT NOT NULL,
  body_en TEXT NOT NULL,
  booking_number VARCHAR(64) NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  created_at_utc VARCHAR(64) NOT NULL,
  INDEX idx_notifications_role_read (target_role, is_read)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
