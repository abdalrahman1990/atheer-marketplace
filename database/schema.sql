-- =============================================================================
-- Miqad (ميعاد) — PostgreSQL 16 Reference Database Schema
-- Rules Enforced:
--   1. All monetary amounts stored as BIGINT in currency minor units (e.g., cents).
--   2. All timestamps stored in TIMESTAMPTZ (UTC).
--   3. Atomic slot capacity enforced via CHECK (booked_count <= capacity) + FOR UPDATE.
--   4. Double-entry immutable ledger (no UPDATE / DELETE on ledger_entries).
--   5. Idempotency keys for every financial operation.
--   6. Strict separation between dispute decision-maker and payout executor.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. ENUMS
-- -----------------------------------------------------------------------------
CREATE TYPE user_role_type AS ENUM (
  'influencer',
  'talent_manager',
  'company_owner',
  'company_campaign',
  'company_finance',
  'admin_support',
  'admin_finance',
  'admin_super'
);

CREATE TYPE auth_provider_type AS ENUM ('email', 'apple', 'google');

CREATE TYPE moderation_status AS ENUM ('pending', 'approved', 'rejected', 'flagged');

CREATE TYPE license_status AS ENUM ('pending', 'verified', 'rejected', 'expired');

CREATE TYPE booking_status AS ENUM (
  'requested',
  'countered',
  'awaiting_payment',
  'confirmed',
  'draft_submitted',
  'revision_requested',
  'approved',
  'published',
  'completed',
  'disputed',
  'declined',
  'expired',
  'cancelled'
);

CREATE TYPE social_platform AS ENUM (
  'instagram',
  'tiktok',
  'snapchat',
  'youtube',
  'x'
);

CREATE TYPE ledger_account_type AS ENUM (
  'company_clearing',
  'escrow_holding',
  'platform_revenue',
  'influencer_payable',
  'refund_clearing',
  'tax_reserve'
);

CREATE TYPE ledger_direction AS ENUM ('debit', 'credit');

CREATE TYPE dispute_outcome AS ENUM (
  'full_payout_to_influencer',
  'partial_refund',
  'full_refund_to_company',
  'resume_execution'
);

-- -----------------------------------------------------------------------------
-- 2. COUNTRIES & ROLLOUT RULES
-- -----------------------------------------------------------------------------
CREATE TABLE countries (
  code CHAR(2) PRIMARY KEY, -- ISO 3166-1 alpha-2 (e.g. 'US', 'SA', 'AE')
  name_ar VARCHAR(120) NOT NULL,
  name_en VARCHAR(120) NOT NULL,
  default_currency CHAR(3) NOT NULL DEFAULT 'USD',
  ad_license_required BOOLEAN NOT NULL DEFAULT FALSE,
  escrow_hold_days INTEGER NOT NULL DEFAULT 7 CHECK (escrow_hold_days >= 0),
  default_commission_bps INTEGER NOT NULL DEFAULT 1500 CHECK (default_commission_bps BETWEEN 0 AND 5000), -- 15.00%
  default_buyer_fee_bps INTEGER NOT NULL DEFAULT 500 CHECK (default_buyer_fee_bps BETWEEN 0 AND 3000),    -- 5.00%
  payment_provider_key VARCHAR(64) NOT NULL DEFAULT 'sandbox_usd',
  is_active BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 3. USERS, AUTH & RBAC
-- -----------------------------------------------------------------------------
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE,
  password_hash TEXT,
  full_name VARCHAR(160) NOT NULL,
  preferred_locale VARCHAR(5) NOT NULL DEFAULT 'ar' CHECK (preferred_locale IN ('ar', 'en')),
  primary_role user_role_type NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  is_suspended BOOLEAN NOT NULL DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE user_auth_identities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider auth_provider_type NOT NULL,
  provider_subject VARCHAR(255) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (provider, provider_subject)
);

CREATE TABLE user_devices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  push_platform VARCHAR(10) NOT NULL CHECK (push_platform IN ('fcm', 'apns')),
  push_token TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, push_token)
);

-- -----------------------------------------------------------------------------
-- 4. INFLUENCER PROFILES, PHOTOS (NO FEED/VIDEO), LICENSES & PAYOUTS
-- -----------------------------------------------------------------------------
CREATE TABLE influencer_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES users(id),
  display_name_ar VARCHAR(140) NOT NULL,
  display_name_en VARCHAR(140) NOT NULL,
  bio_ar TEXT,
  bio_en TEXT,
  country_code CHAR(2) NOT NULL REFERENCES countries(code),
  languages VARCHAR(10)[] NOT NULL DEFAULT ARRAY['ar', 'en'],
  categories VARCHAR(64)[] NOT NULL DEFAULT ARRAY[]::VARCHAR[],
  profile_status moderation_status NOT NULL DEFAULT 'pending',
  is_identity_verified BOOLEAN NOT NULL DEFAULT FALSE,
  rating_avg_bps INTEGER NOT NULL DEFAULT 0, -- e.g. 490 = 4.90
  rating_count INTEGER NOT NULL DEFAULT 0,
  approved_by UUID REFERENCES users(id),
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE talent_manager_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  influencer_id UUID NOT NULL REFERENCES influencer_profiles(id) ON DELETE CASCADE,
  manager_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  can_manage_requests BOOLEAN NOT NULL DEFAULT TRUE,
  can_manage_calendar BOOLEAN NOT NULL DEFAULT TRUE,
  can_chat BOOLEAN NOT NULL DEFAULT TRUE,
  -- Hard rule: Talent manager NEVER alters payout account
  can_modify_payout_account BOOLEAN NOT NULL DEFAULT FALSE CHECK (can_modify_payout_account = FALSE),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (influencer_id, manager_user_id)
);

-- Curated photo gallery ONLY (strictly no posts, videos, or content feed)
CREATE TABLE influencer_photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  influencer_id UUID NOT NULL REFERENCES influencer_profiles(id) ON DELETE CASCADE,
  s3_object_key TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  status moderation_status NOT NULL DEFAULT 'pending',
  reviewed_by UUID REFERENCES users(id),
  reviewed_at TIMESTAMPTZ,
  rejection_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE social_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  influencer_id UUID NOT NULL REFERENCES influencer_profiles(id) ON DELETE CASCADE,
  platform social_platform NOT NULL,
  handle VARCHAR(120) NOT NULL,
  followers_count INTEGER NOT NULL DEFAULT 0 CHECK (followers_count >= 0),
  engagement_bps INTEGER NOT NULL DEFAULT 0,
  encrypted_oauth_token TEXT, -- AES-256-GCM encrypted on application tier
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (influencer_id, platform, handle)
);

CREATE TABLE ad_licenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  influencer_id UUID NOT NULL REFERENCES influencer_profiles(id) ON DELETE CASCADE,
  country_code CHAR(2) NOT NULL REFERENCES countries(code),
  license_number VARCHAR(120) NOT NULL,
  document_s3_key TEXT NOT NULL,
  status license_status NOT NULL DEFAULT 'pending',
  expires_at TIMESTAMPTZ NOT NULL,
  reviewed_by UUID REFERENCES users(id),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE payout_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  influencer_id UUID NOT NULL REFERENCES influencer_profiles(id) ON DELETE CASCADE,
  provider_key VARCHAR(64) NOT NULL,
  account_label VARCHAR(120) NOT NULL,
  encrypted_beneficiary_payload TEXT NOT NULL, -- Encrypted IBAN/Routing/Token
  currency CHAR(3) NOT NULL DEFAULT 'USD',
  is_default BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 5. SERVICES & ATOMIC CAPACITY CALENDAR
-- -----------------------------------------------------------------------------
CREATE TABLE services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  influencer_id UUID NOT NULL REFERENCES influencer_profiles(id) ON DELETE CASCADE,
  title_ar VARCHAR(160) NOT NULL,
  title_en VARCHAR(160) NOT NULL,
  platform social_platform NOT NULL,
  ad_format VARCHAR(80) NOT NULL, -- e.g. 'story_series', 'reel_integration', 'dedicated_post'
  price_minor BIGINT NOT NULL CHECK (price_minor > 0),
  currency CHAR(3) NOT NULL DEFAULT 'USD',
  revisions_included INTEGER NOT NULL DEFAULT 2 CHECK (revisions_included >= 0),
  requires_draft BOOLEAN NOT NULL DEFAULT TRUE,
  retention_hours INTEGER NOT NULL DEFAULT 24 CHECK (retention_hours > 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE availability_slots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  influencer_id UUID NOT NULL REFERENCES influencer_profiles(id) ON DELETE CASCADE,
  slot_date_utc DATE NOT NULL,
  start_at_utc TIMESTAMPTZ NOT NULL,
  end_at_utc TIMESTAMPTZ NOT NULL,
  capacity INTEGER NOT NULL DEFAULT 1 CHECK (capacity > 0),
  booked_count INTEGER NOT NULL DEFAULT 0 CHECK (booked_count >= 0 AND booked_count <= capacity),
  is_blocked BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (end_at_utc > start_at_utc)
);

-- -----------------------------------------------------------------------------
-- 6. COMPANIES, TEAM MEMBERS & FAVORITES
-- -----------------------------------------------------------------------------
CREATE TABLE companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  legal_name VARCHAR(200) NOT NULL,
  country_code CHAR(2) NOT NULL REFERENCES countries(code),
  tax_id VARCHAR(80),
  billing_email VARCHAR(255) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE company_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role user_role_type NOT NULL CHECK (role IN ('company_owner', 'company_campaign', 'company_finance')),
  invited_by UUID REFERENCES users(id),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (company_id, user_id)
);

CREATE TABLE favorites (
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  influencer_id UUID NOT NULL REFERENCES influencer_profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (company_id, influencer_id)
);

-- -----------------------------------------------------------------------------
-- 7. BOOKINGS, CONTRACTS, DRAFTS, PUBLISH PROOFS & REVIEWS
-- -----------------------------------------------------------------------------
CREATE TABLE bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_number VARCHAR(32) NOT NULL UNIQUE,
  company_id UUID NOT NULL REFERENCES companies(id),
  created_by_user_id UUID NOT NULL REFERENCES users(id),
  influencer_id UUID NOT NULL REFERENCES influencer_profiles(id),
  service_id UUID NOT NULL REFERENCES services(id),
  slot_id UUID NOT NULL REFERENCES availability_slots(id),
  target_country_code CHAR(2) NOT NULL REFERENCES countries(code),
  status booking_status NOT NULL DEFAULT 'requested',
  currency CHAR(3) NOT NULL DEFAULT 'USD',
  -- Locked financial snapshot at booking time (minor units)
  commission_bps INTEGER NOT NULL,
  buyer_fee_bps INTEGER NOT NULL,
  service_price_minor BIGINT NOT NULL CHECK (service_price_minor > 0),
  buyer_fee_minor BIGINT NOT NULL CHECK (buyer_fee_minor >= 0),
  total_charged_minor BIGINT NOT NULL CHECK (total_charged_minor = service_price_minor + buyer_fee_minor),
  platform_commission_minor BIGINT NOT NULL CHECK (platform_commission_minor >= 0),
  influencer_net_minor BIGINT NOT NULL CHECK (influencer_net_minor = service_price_minor - platform_commission_minor),
  requires_draft BOOLEAN NOT NULL DEFAULT TRUE,
  revisions_allowed INTEGER NOT NULL DEFAULT 2,
  revisions_used INTEGER NOT NULL DEFAULT 0,
  brief_text TEXT NOT NULL,
  contract_snapshot_json JSONB,
  -- UTC SLA Deadlines
  response_deadline_utc TIMESTAMPTZ NOT NULL, -- 48h from request
  payment_deadline_utc TIMESTAMPTZ,           -- 24h from agreement
  draft_deadline_utc TIMESTAMPTZ,             -- 72h before publish slot
  review_deadline_utc TIMESTAMPTZ,            -- 48h from draft submission (Support escalation, no auto-approve)
  publish_deadline_utc TIMESTAMPTZ,           -- Within 60 days from payment
  auto_complete_deadline_utc TIMESTAMPTZ,     -- 72h after publish proof
  paid_at_utc TIMESTAMPTZ,
  published_at_utc TIMESTAMPTZ,
  completed_at_utc TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE booking_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  from_status booking_status,
  to_status booking_status NOT NULL,
  changed_by_user_id UUID REFERENCES users(id),
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE booking_drafts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL,
  media_s3_key TEXT NOT NULL,
  caption_text TEXT,
  submitted_by_user_id UUID NOT NULL REFERENCES users(id),
  company_feedback TEXT,
  is_approved BOOLEAN,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (booking_id, version_number)
);

-- Private to Company and Platform Support only
CREATE TABLE publish_proofs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  external_post_url TEXT,
  screenshot_s3_key TEXT,
  paid_disclosure_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
  submitted_by_user_id UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  reviewer_user_id UUID NOT NULL REFERENCES users(id),
  reviewee_user_id UUID NOT NULL REFERENCES users(id),
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (booking_id, reviewer_user_id)
);

-- -----------------------------------------------------------------------------
-- 8. CHAT (CONTACT MASKING BEFORE PAYMENT), NOTIFICATIONS, REPORTS & BLOCKS
-- -----------------------------------------------------------------------------
CREATE TABLE chat_threads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL UNIQUE REFERENCES bookings(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id UUID NOT NULL REFERENCES chat_threads(id) ON DELETE CASCADE,
  sender_user_id UUID NOT NULL REFERENCES users(id),
  raw_body TEXT NOT NULL,
  sanitized_body TEXT NOT NULL, -- Contact details masked when booking is unpaid
  contains_masked_contact BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_user_id UUID NOT NULL REFERENCES users(id),
  target_type VARCHAR(32) NOT NULL CHECK (target_type IN ('user', 'photo', 'message', 'booking')),
  target_id UUID NOT NULL,
  reason TEXT NOT NULL,
  status moderation_status NOT NULL DEFAULT 'pending',
  reviewed_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE user_blocks (
  blocker_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  blocked_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (blocker_user_id, blocked_user_id)
);

CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_type VARCHAR(64) NOT NULL,
  title_ar VARCHAR(180) NOT NULL,
  title_en VARCHAR(180) NOT NULL,
  body_ar TEXT NOT NULL,
  body_en TEXT NOT NULL,
  reference_id UUID,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 9. PAYMENTS, IDEMPOTENCY, IMMUTABLE DOUBLE-ENTRY LEDGER & DISPUTES
-- -----------------------------------------------------------------------------
CREATE TABLE idempotency_keys (
  key VARCHAR(128) PRIMARY KEY,
  operation_type VARCHAR(64) NOT NULL,
  request_hash VARCHAR(64) NOT NULL,
  response_status INTEGER,
  response_payload JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE payment_intents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES bookings(id),
  provider_key VARCHAR(64) NOT NULL,
  provider_reference VARCHAR(160) NOT NULL,
  amount_minor BIGINT NOT NULL CHECK (amount_minor > 0),
  currency CHAR(3) NOT NULL DEFAULT 'USD',
  status VARCHAR(32) NOT NULL, -- 'authorized', 'captured', 'failed', 'refunded'
  idempotency_key VARCHAR(128) NOT NULL UNIQUE REFERENCES idempotency_keys(key),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE ledger_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_code VARCHAR(64) NOT NULL UNIQUE,
  account_type ledger_account_type NOT NULL,
  owner_id UUID, -- NULL for platform accounts
  currency CHAR(3) NOT NULL DEFAULT 'USD',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE ledger_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID REFERENCES bookings(id),
  transaction_type VARCHAR(48) NOT NULL, -- 'booking_capture', 'refund', 'payout', 'dispute_settlement'
  idempotency_key VARCHAR(128) NOT NULL UNIQUE REFERENCES idempotency_keys(key),
  description TEXT NOT NULL,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE ledger_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id UUID NOT NULL REFERENCES ledger_transactions(id),
  account_id UUID NOT NULL REFERENCES ledger_accounts(id),
  direction ledger_direction NOT NULL,
  amount_minor BIGINT NOT NULL CHECK (amount_minor > 0),
  currency CHAR(3) NOT NULL DEFAULT 'USD',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enforce immutability of double-entry ledger rows
CREATE OR REPLACE FUNCTION prevent_ledger_mutation()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'Ledger entries are immutable and cannot be updated or deleted';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_ledger_entries_immutable
  BEFORE UPDATE OR DELETE ON ledger_entries
  FOR EACH ROW EXECUTE FUNCTION prevent_ledger_mutation();

CREATE TABLE disputes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL UNIQUE REFERENCES bookings(id),
  opened_by_user_id UUID NOT NULL REFERENCES users(id),
  reason TEXT NOT NULL,
  evidence_deadline_utc TIMESTAMPTZ NOT NULL,   -- 48 hours
  resolution_deadline_utc TIMESTAMPTZ NOT NULL, -- 5 business days
  outcome dispute_outcome,
  refund_ratio_bps INTEGER CHECK (refund_ratio_bps BETWEEN 0 AND 10000),
  decision_note TEXT,
  decided_by_support_id UUID REFERENCES users(id),
  decided_at_utc TIMESTAMPTZ,
  -- Segregation of duties: the person deciding a dispute CANNOT execute the financial transfer
  payout_executed_by_finance_id UUID REFERENCES users(id),
  payout_executed_at_utc TIMESTAMPTZ,
  CHECK (
    decided_by_support_id IS NULL
    OR payout_executed_by_finance_id IS NULL
    OR decided_by_support_id <> payout_executed_by_finance_id
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE dispute_evidences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dispute_id UUID NOT NULL REFERENCES disputes(id) ON DELETE CASCADE,
  submitted_by_user_id UUID NOT NULL REFERENCES users(id),
  description TEXT NOT NULL,
  attachment_s3_key TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE payouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES bookings(id),
  influencer_id UUID NOT NULL REFERENCES influencer_profiles(id),
  payout_account_id UUID NOT NULL REFERENCES payout_accounts(id),
  amount_minor BIGINT NOT NULL CHECK (amount_minor > 0),
  currency CHAR(3) NOT NULL DEFAULT 'USD',
  provider_key VARCHAR(64) NOT NULL,
  provider_transfer_ref VARCHAR(160),
  status VARCHAR(32) NOT NULL DEFAULT 'scheduled',
  hold_until_utc TIMESTAMPTZ NOT NULL,
  executed_by_finance_id UUID REFERENCES users(id),
  idempotency_key VARCHAR(128) NOT NULL UNIQUE REFERENCES idempotency_keys(key),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id UUID NOT NULL REFERENCES users(id),
  actor_role user_role_type NOT NULL,
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(64) NOT NULL,
  entity_id UUID,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for core search & operational queues
CREATE INDEX idx_influencers_search ON influencer_profiles (country_code, profile_status) WHERE profile_status = 'approved';
CREATE INDEX idx_slots_availability ON availability_slots (influencer_id, slot_date_utc) WHERE is_blocked = FALSE;
CREATE INDEX idx_bookings_status_deadlines ON bookings (status, response_deadline_utc, payment_deadline_utc);
CREATE INDEX idx_ledger_account_entries ON ledger_entries (account_id, created_at);
CREATE INDEX idx_admin_audit_actor ON admin_audit_logs (actor_user_id, created_at DESC);
