import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  COUNTRIES,
  INFLUENCERS,
  INITIAL_BOOKINGS,
  INITIAL_CHAT_MESSAGES,
  INITIAL_DISPUTES,
  INITIAL_LEDGER,
} from './initialData.ts';
import { DEMO_ACCOUNTS, type AuthUserSession } from '../src/domain/permissions.ts';
import type {
  BookingRecord,
  BookingStatus,
  ChatMessage,
  CountryRule,
  DisputeRecord,
  InfluencerListing,
  LedgerEntryRow,
  NotificationRecord,
  SocialPlatform,
  UserRole,
} from '../src/types/miqad.ts';

export const DEFAULT_DEMO_PASSWORD = 'AtheerDemo2026!';

export interface DbUserRow extends AuthUserSession {
  passwordHash: string;
  influencerId?: string;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function nowUtcLabel(): string {
  return new Date().toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
}

export function createDatabase(dbPath = process.env.DATABASE_PATH || './data/atheer.db'): DatabaseSync {
  if (dbPath !== ':memory:') {
    const dir = path.dirname(path.resolve(dbPath));
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');
  if (dbPath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
  }

  initSchema(db);
  seedDatabaseIfEmpty(db);
  syncThreeAccountModel(db);
  return db;
}

function syncThreeAccountModel(db: DatabaseSync): void {
  const legacyRoles = [
    'talent_manager',
    'company_campaign',
    'company_finance',
    'admin_support',
    'admin_finance',
  ];
  const placeholders = legacyRoles.map(() => '?').join(', ');
  db.prepare(`DELETE FROM users WHERE role IN (${placeholders})`).run(...legacyRoles);
  db.prepare(`DELETE FROM notifications WHERE target_role IN (${placeholders})`).run(...legacyRoles);
  db.prepare(`UPDATE users SET name_ar = ?, name_en = ? WHERE role = ?`).run(
    'حساب الشركة / العميل · Maison Lumière',
    'Company / Client · Maison Lumière',
    'company_owner',
  );
  db.prepare(`UPDATE users SET name_ar = ?, name_en = ? WHERE role = ?`).run(
    'حساب المؤثر · ليان العتيبي',
    'Creator · Layan Al-Otaibi',
    'influencer',
  );
  db.prepare(`UPDATE users SET name_ar = ?, name_en = ? WHERE role = ?`).run(
    'لوحة الإدارة · أثير',
    'Admin Dashboard · Atheer',
    'admin_super',
  );
}

function initSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS countries (
      code TEXT PRIMARY KEY,
      name_ar TEXT NOT NULL,
      name_en TEXT NOT NULL,
      currency TEXT NOT NULL,
      ad_license_required INTEGER NOT NULL,
      escrow_hold_days INTEGER NOT NULL,
      commission_bps INTEGER NOT NULL,
      buyer_fee_bps INTEGER NOT NULL,
      provider_key TEXT NOT NULL,
      is_active INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      name_ar TEXT NOT NULL,
      name_en TEXT NOT NULL,
      role TEXT NOT NULL,
      avatar_url TEXT,
      password_hash TEXT NOT NULL,
      influencer_id TEXT
    );

    CREATE TABLE IF NOT EXISTS influencers (
      id TEXT PRIMARY KEY,
      name_ar TEXT NOT NULL,
      name_en TEXT NOT NULL,
      country_code TEXT NOT NULL,
      city_ar TEXT NOT NULL,
      city_en TEXT NOT NULL,
      languages_json TEXT NOT NULL,
      category_ar TEXT NOT NULL,
      category_en TEXT NOT NULL,
      followers_total INTEGER NOT NULL,
      rating TEXT NOT NULL,
      profile_status TEXT NOT NULL,
      kyc_verified INTEGER NOT NULL,
      licenses_json TEXT NOT NULL,
      license_number TEXT,
      portrait_url TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS social_accounts (
      id TEXT PRIMARY KEY,
      influencer_id TEXT NOT NULL,
      platform TEXT NOT NULL,
      handle TEXT NOT NULL,
      followers INTEGER NOT NULL,
      verified INTEGER NOT NULL,
      FOREIGN KEY(influencer_id) REFERENCES influencers(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS influencer_photos (
      id TEXT PRIMARY KEY,
      influencer_id TEXT NOT NULL,
      url TEXT NOT NULL,
      status TEXT NOT NULL,
      FOREIGN KEY(influencer_id) REFERENCES influencers(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS ad_services (
      id TEXT PRIMARY KEY,
      influencer_id TEXT NOT NULL,
      title_ar TEXT NOT NULL,
      title_en TEXT NOT NULL,
      platform TEXT NOT NULL,
      ad_format_ar TEXT NOT NULL,
      ad_format_en TEXT NOT NULL,
      price_minor INTEGER NOT NULL,
      revisions_included INTEGER NOT NULL,
      requires_draft INTEGER NOT NULL,
      retention_hours INTEGER NOT NULL,
      FOREIGN KEY(influencer_id) REFERENCES influencers(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS calendar_slots (
      id TEXT PRIMARY KEY,
      influencer_id TEXT NOT NULL,
      date_utc TEXT NOT NULL,
      window_utc TEXT NOT NULL,
      capacity INTEGER NOT NULL,
      booked_count INTEGER NOT NULL,
      FOREIGN KEY(influencer_id) REFERENCES influencers(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      booking_number TEXT UNIQUE NOT NULL,
      influencer_id TEXT NOT NULL,
      influencer_name_ar TEXT NOT NULL,
      influencer_name_en TEXT NOT NULL,
      company_name TEXT NOT NULL,
      service_title_ar TEXT NOT NULL,
      service_title_en TEXT NOT NULL,
      target_country_code TEXT NOT NULL,
      slot_id TEXT,
      slot_date_utc TEXT NOT NULL,
      status TEXT NOT NULL,
      service_price_minor INTEGER NOT NULL,
      commission_bps INTEGER NOT NULL,
      buyer_fee_bps INTEGER NOT NULL,
      requires_draft INTEGER NOT NULL,
      revisions_allowed INTEGER NOT NULL,
      revisions_used INTEGER NOT NULL,
      brief_text TEXT NOT NULL,
      draft_caption TEXT,
      proof_url TEXT,
      deadline_label_ar TEXT NOT NULL,
      deadline_label_en TEXT NOT NULL,
      created_at_utc TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS chat_messages (
      id TEXT PRIMARY KEY,
      booking_number TEXT NOT NULL,
      sender_name_ar TEXT NOT NULL,
      sender_name_en TEXT NOT NULL,
      sender_type TEXT NOT NULL,
      raw_body TEXT NOT NULL,
      timestamp_utc TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS disputes (
      id TEXT PRIMARY KEY,
      booking_number TEXT NOT NULL,
      company_name TEXT NOT NULL,
      influencer_name_ar TEXT NOT NULL,
      influencer_name_en TEXT NOT NULL,
      amount_frozen_minor INTEGER NOT NULL,
      reason_ar TEXT NOT NULL,
      reason_en TEXT NOT NULL,
      evidence_deadline_utc TEXT NOT NULL,
      resolution_deadline_utc TEXT NOT NULL,
      decided_by_support TEXT,
      decision_outcome TEXT,
      payout_executed_by_finance TEXT
    );

    CREATE TABLE IF NOT EXISTS ledger_entries (
      id TEXT PRIMARY KEY,
      idempotency_key TEXT UNIQUE NOT NULL,
      booking_number TEXT NOT NULL,
      account_code TEXT NOT NULL,
      direction TEXT NOT NULL,
      amount_minor INTEGER NOT NULL,
      description_ar TEXT NOT NULL,
      description_en TEXT NOT NULL,
      created_at_utc TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      target_role TEXT NOT NULL,
      type TEXT NOT NULL,
      title_ar TEXT NOT NULL,
      title_en TEXT NOT NULL,
      body_ar TEXT NOT NULL,
      body_en TEXT NOT NULL,
      booking_number TEXT,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at_utc TEXT NOT NULL
    );
  `);
}

function seedDatabaseIfEmpty(db: DatabaseSync): void {
  const existingUsers = db.prepare('SELECT COUNT(*) AS count FROM users').get() as { count: number };
  if (existingUsers.count > 0) return;

  db.exec('BEGIN');
  try {
    const insertCountry = db.prepare(`
      INSERT INTO countries (
        code, name_ar, name_en, currency, ad_license_required,
        escrow_hold_days, commission_bps, buyer_fee_bps, provider_key, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const c of COUNTRIES) {
      insertCountry.run(
        c.code,
        c.nameAr,
        c.nameEn,
        c.currency,
        c.adLicenseRequired ? 1 : 0,
        c.escrowHoldDays,
        c.commissionBps,
        c.buyerFeeBps,
        c.providerKey,
        c.isActive ? 1 : 0,
      );
    }

    const demoPasswordHash = hashPassword(DEFAULT_DEMO_PASSWORD);
    const insertUser = db.prepare(`
      INSERT INTO users (id, email, name_ar, name_en, role, avatar_url, password_hash, influencer_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const acc of DEMO_ACCOUNTS) {
      const infId =
        acc.role === 'influencer' || acc.role === 'talent_manager' ? 'inf-1' : null;
      insertUser.run(
        acc.id,
        acc.email.toLowerCase(),
        acc.nameAr,
        acc.nameEn,
        acc.role,
        acc.avatarUrl ?? null,
        demoPasswordHash,
        infId,
      );
    }

    const insertInf = db.prepare(`
      INSERT INTO influencers (
        id, name_ar, name_en, country_code, city_ar, city_en, languages_json,
        category_ar, category_en, followers_total, rating, profile_status,
        kyc_verified, licenses_json, license_number, portrait_url
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertPhoto = db.prepare(
      'INSERT INTO influencer_photos (id, influencer_id, url, status) VALUES (?, ?, ?, ?)',
    );
    const insertAccount = db.prepare(
      'INSERT INTO social_accounts (id, influencer_id, platform, handle, followers, verified) VALUES (?, ?, ?, ?, ?, ?)',
    );
    const insertService = db.prepare(`
      INSERT INTO ad_services (
        id, influencer_id, title_ar, title_en, platform, ad_format_ar, ad_format_en,
        price_minor, revisions_included, requires_draft, retention_hours
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertSlot = db.prepare(`
      INSERT INTO calendar_slots (id, influencer_id, date_utc, window_utc, capacity, booked_count)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    for (const inf of INFLUENCERS) {
      insertInf.run(
        inf.id,
        inf.nameAr,
        inf.nameEn,
        inf.countryCode,
        inf.cityAr,
        inf.cityEn,
        JSON.stringify(inf.languages),
        inf.categoryAr,
        inf.categoryEn,
        inf.followersTotal,
        inf.rating,
        inf.profileStatus,
        inf.kycVerified ? 1 : 0,
        JSON.stringify(inf.hasValidLicenseForCountry),
        inf.licenseNumber ?? null,
        inf.portraitUrl,
      );
      for (const p of inf.galleryPhotos) {
        insertPhoto.run(p.id, inf.id, p.url, p.status);
      }
      for (const sa of inf.socialAccounts) {
        insertAccount.run(sa.id, inf.id, sa.platform, sa.handle, sa.followers, sa.verified ? 1 : 0);
      }
      for (const srv of inf.services) {
        insertService.run(
          srv.id,
          inf.id,
          srv.titleAr,
          srv.titleEn,
          srv.platform,
          srv.adFormatAr,
          srv.adFormatEn,
          srv.priceMinor,
          srv.revisionsIncluded,
          srv.requiresDraft ? 1 : 0,
          srv.retentionHours,
        );
      }
      for (const slot of inf.slots) {
        insertSlot.run(slot.id, inf.id, slot.dateUtc, slot.windowUtc, slot.capacity, slot.bookedCount);
      }
    }

    const insertBooking = db.prepare(`
      INSERT INTO bookings (
        id, booking_number, influencer_id, influencer_name_ar, influencer_name_en,
        company_name, service_title_ar, service_title_en, target_country_code,
        slot_id, slot_date_utc, status, service_price_minor, commission_bps,
        buyer_fee_bps, requires_draft, revisions_allowed, revisions_used,
        brief_text, draft_caption, proof_url, deadline_label_ar, deadline_label_en, created_at_utc
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const b of INITIAL_BOOKINGS) {
      insertBooking.run(
        b.id,
        b.bookingNumber,
        b.influencerId,
        b.influencerNameAr,
        b.influencerNameEn,
        b.companyName,
        b.serviceTitleAr,
        b.serviceTitleEn,
        b.targetCountryCode,
        b.id === 'bk-101' ? 'slot-1' : b.id === 'bk-102' ? 'slot-4' : 'slot-6',
        b.slotDateUtc,
        b.status,
        b.servicePriceMinor,
        b.commissionBps,
        b.buyerFeeBps,
        b.requiresDraft ? 1 : 0,
        b.revisionsAllowed,
        b.revisionsUsed,
        b.briefText,
        b.draftCaption ?? null,
        b.proofUrl ?? null,
        b.deadlineLabelAr,
        b.deadlineLabelEn,
        '2026-11-25 10:00 UTC',
      );
    }

    const insertMsg = db.prepare(`
      INSERT INTO chat_messages (
        id, booking_number, sender_name_ar, sender_name_en, sender_type, raw_body, timestamp_utc
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    for (const m of INITIAL_CHAT_MESSAGES) {
      insertMsg.run(
        m.id,
        'AT-2026-1039',
        m.senderNameAr,
        m.senderNameEn,
        m.senderType,
        m.rawBody,
        m.timestampUtc,
      );
    }

    const insertDispute = db.prepare(`
      INSERT INTO disputes (
        id, booking_number, company_name, influencer_name_ar, influencer_name_en,
        amount_frozen_minor, reason_ar, reason_en, evidence_deadline_utc,
        resolution_deadline_utc, decided_by_support, decision_outcome, payout_executed_by_finance
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const d of INITIAL_DISPUTES) {
      insertDispute.run(
        d.id,
        d.bookingNumber,
        d.companyName,
        d.influencerNameAr,
        d.influencerNameEn,
        d.amountFrozenMinor,
        d.reasonAr,
        d.reasonEn,
        d.evidenceDeadlineUtc,
        d.resolutionDeadlineUtc,
        d.decidedBySupport ?? null,
        d.decisionOutcome ?? null,
        d.payoutExecutedByFinance ?? null,
      );
    }

    const insertLedger = db.prepare(`
      INSERT INTO ledger_entries (
        id, idempotency_key, booking_number, account_code, direction,
        amount_minor, description_ar, description_en, created_at_utc
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const row of INITIAL_LEDGER) {
      insertLedger.run(
        row.id,
        `seed-${row.id}`,
        row.bookingNumber,
        row.accountCode,
        row.direction,
        row.amountMinor,
        row.descriptionAr,
        row.descriptionEn,
        row.createdAtUtc,
      );
    }

    const starterNotifications: Omit<NotificationRecord, 'id'>[] = [
      {
        targetRole: 'company_owner',
        type: 'draft',
        titleAr: 'تم رفع مسودة الإعلان للحجز AT-2026-1041',
        titleEn: 'Ad draft submitted for AT-2026-1041',
        bodyAr: 'رفعت ليان العتيبي النسخة الأولى؛ متبقي ٣٨ ساعة لمراجعة المسودة.',
        bodyEn: 'Layan Al-Otaibi uploaded v1 draft; 38h remaining for review.',
        bookingNumber: 'AT-2026-1041',
        isRead: false,
        createdAtUtc: '2026-11-25 16:30 UTC',
      },
      {
        targetRole: 'company_owner',
        type: 'payment',
        titleAr: 'حجز بانتظار الدفع — AT-2026-1039',
        titleEn: 'Payment awaiting capture — AT-2026-1039',
        bodyAr: 'مهلة الدفع لطلب طارق المنصور تنتهي خلال ١٩ ساعة.',
        bodyEn: 'Payment window for Tariq Al-Mansoor expires in 19h.',
        bookingNumber: 'AT-2026-1039',
        isRead: false,
        createdAtUtc: '2026-11-25 14:40 UTC',
      },
      {
        targetRole: 'influencer',
        type: 'booking',
        titleAr: 'اعتماد الصور ورخصة الإعلان SA مكتمل',
        titleEn: 'Profile photos & SA license verified',
        bodyAr: 'ملفك ظاهر الآن للشركات مع نافذتين متاحتين في ديسمبر.',
        bodyEn: 'Your profile is live to brands with 2 open December slots.',
        isRead: false,
        createdAtUtc: '2026-11-25 11:20 UTC',
      },
      {
        targetRole: 'admin_super',
        type: 'moderation',
        titleAr: 'ملف مؤثر بانتظار المراجعة — أمل السبيعي',
        titleEn: 'Creator verification pending — Amal Al-Subaie',
        bodyAr: 'صورة الاستوديو ورخصة موثوق بانتظار اعتماد الإدارة.',
        bodyEn: 'Studio photo and MAWTHOOQ license awaiting Admin review.',
        isRead: false,
        createdAtUtc: '2026-11-25 12:10 UTC',
      },
      {
        targetRole: 'admin_super',
        type: 'dispute',
        titleAr: 'ملخص الرقابة: ٤ دول مفعلة و١ نزاع بانتظار الصرف',
        titleEn: 'Governance summary: 1 dispute payout queued',
        bodyAr: 'جميع قيود الضمان متوازنة في دفتر القيد المزدوج.',
        bodyEn: 'All escrow ledger accounts balanced across active jurisdictions.',
        bookingNumber: 'AT-2026-1018',
        isRead: false,
        createdAtUtc: '2026-11-25 15:10 UTC',
      },
    ];

    const insertNotif = db.prepare(`
      INSERT INTO notifications (
        id, target_role, type, title_ar, title_en, body_ar, body_en,
        booking_number, is_read, created_at_utc
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    starterNotifications.forEach((n, index) => {
      insertNotif.run(
        `notif-seed-${index + 1}`,
        n.targetRole,
        n.type,
        n.titleAr,
        n.titleEn,
        n.bodyAr,
        n.bodyEn,
        n.bookingNumber ?? null,
        n.isRead ? 1 : 0,
        n.createdAtUtc,
      );
    });

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function findUserByEmail(db: DatabaseSync, email: string): DbUserRow | null {
  const row = db
    .prepare(
      'SELECT id, email, name_ar, name_en, role, avatar_url, password_hash, influencer_id FROM users WHERE email = ?',
    )
    .get(email.trim().toLowerCase()) as
    | {
        id: string;
        email: string;
        name_ar: string;
        name_en: string;
        role: UserRole;
        avatar_url: string | null;
        password_hash: string;
        influencer_id: string | null;
      }
    | undefined;
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    nameAr: row.name_ar,
    nameEn: row.name_en,
    role: row.role,
    avatarUrl: row.avatar_url ?? undefined,
    passwordHash: row.password_hash,
    influencerId: row.influencer_id ?? undefined,
  };
}

export function findUserByRole(db: DatabaseSync, role: UserRole): DbUserRow | null {
  const row = db
    .prepare(
      'SELECT id, email, name_ar, name_en, role, avatar_url, password_hash, influencer_id FROM users WHERE role = ? LIMIT 1',
    )
    .get(role) as
    | {
        id: string;
        email: string;
        name_ar: string;
        name_en: string;
        role: UserRole;
        avatar_url: string | null;
        password_hash: string;
        influencer_id: string | null;
      }
    | undefined;
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    nameAr: row.name_ar,
    nameEn: row.name_en,
    role: row.role,
    avatarUrl: row.avatar_url ?? undefined,
    passwordHash: row.password_hash,
    influencerId: row.influencer_id ?? undefined,
  };
}

export function listCountries(db: DatabaseSync): CountryRule[] {
  const rows = db.prepare('SELECT * FROM countries ORDER BY code ASC').all() as {
    code: string;
    name_ar: string;
    name_en: string;
    currency: string;
    ad_license_required: number;
    escrow_hold_days: number;
    commission_bps: number;
    buyer_fee_bps: number;
    provider_key: string;
    is_active: number;
  }[];
  return rows.map((r) => ({
    code: r.code,
    nameAr: r.name_ar,
    nameEn: r.name_en,
    currency: r.currency,
    adLicenseRequired: Boolean(r.ad_license_required),
    escrowHoldDays: r.escrow_hold_days,
    commissionBps: r.commission_bps,
    buyerFeeBps: r.buyer_fee_bps,
    providerKey: r.provider_key,
    isActive: Boolean(r.is_active),
  }));
}

export function listInfluencers(db: DatabaseSync): InfluencerListing[] {
  const infRows = db.prepare('SELECT * FROM influencers ORDER BY id ASC').all() as {
    id: string;
    name_ar: string;
    name_en: string;
    country_code: string;
    city_ar: string;
    city_en: string;
    languages_json: string;
    category_ar: string;
    category_en: string;
    followers_total: number;
    rating: string;
    profile_status: 'pending' | 'approved' | 'rejected';
    kyc_verified: number;
    licenses_json: string;
    license_number: string | null;
    portrait_url: string;
  }[];

  const photoStmt = db.prepare(
    'SELECT id, url, status FROM influencer_photos WHERE influencer_id = ? ORDER BY rowid ASC',
  );
  const accountStmt = db.prepare(
    'SELECT id, platform, handle, followers, verified FROM social_accounts WHERE influencer_id = ? ORDER BY rowid ASC',
  );
  const serviceStmt = db.prepare(
    'SELECT * FROM ad_services WHERE influencer_id = ? ORDER BY rowid ASC',
  );
  const slotStmt = db.prepare(
    'SELECT * FROM calendar_slots WHERE influencer_id = ? ORDER BY date_utc ASC',
  );

  return infRows.map((inf) => {
    const photos = photoStmt.all(inf.id) as {
      id: string;
      url: string;
      status: 'approved' | 'pending' | 'rejected';
    }[];
    const accounts = accountStmt.all(inf.id) as {
      id: string;
      platform: SocialPlatform;
      handle: string;
      followers: number;
      verified: number;
    }[];
    const services = serviceStmt.all(inf.id) as {
      id: string;
      title_ar: string;
      title_en: string;
      platform: SocialPlatform;
      ad_format_ar: string;
      ad_format_en: string;
      price_minor: number;
      revisions_included: number;
      requires_draft: number;
      retention_hours: number;
    }[];
    const slots = slotStmt.all(inf.id) as {
      id: string;
      date_utc: string;
      window_utc: string;
      capacity: number;
      booked_count: number;
    }[];

    return {
      id: inf.id,
      nameAr: inf.name_ar,
      nameEn: inf.name_en,
      countryCode: inf.country_code,
      cityAr: inf.city_ar,
      cityEn: inf.city_en,
      languages: JSON.parse(inf.languages_json) as ('ar' | 'en')[],
      categoryAr: inf.category_ar,
      categoryEn: inf.category_en,
      followersTotal: inf.followers_total,
      rating: inf.rating,
      profileStatus: inf.profile_status,
      kycVerified: Boolean(inf.kyc_verified),
      hasValidLicenseForCountry: JSON.parse(inf.licenses_json) as Record<string, boolean>,
      licenseNumber: inf.license_number ?? undefined,
      portraitUrl: inf.portrait_url,
      galleryPhotos: photos.map((p) => ({ id: p.id, url: p.url, status: p.status })),
      socialAccounts: accounts.map((a) => ({
        id: a.id,
        platform: a.platform,
        handle: a.handle,
        followers: a.followers,
        verified: Boolean(a.verified),
      })),
      services: services.map((s) => ({
        id: s.id,
        titleAr: s.title_ar,
        titleEn: s.title_en,
        platform: s.platform,
        adFormatAr: s.ad_format_ar,
        adFormatEn: s.ad_format_en,
        priceMinor: s.price_minor,
        revisionsIncluded: s.revisions_included,
        requiresDraft: Boolean(s.requires_draft),
        retentionHours: s.retention_hours,
      })),
      slots: slots.map((sl) => ({
        id: sl.id,
        dateUtc: sl.date_utc,
        windowUtc: sl.window_utc,
        capacity: sl.capacity,
        bookedCount: sl.booked_count,
      })),
    };
  });
}

export function listBookings(db: DatabaseSync): BookingRecord[] {
  const rows = db.prepare('SELECT * FROM bookings ORDER BY rowid DESC').all() as {
    id: string;
    booking_number: string;
    influencer_id: string;
    influencer_name_ar: string;
    influencer_name_en: string;
    company_name: string;
    service_title_ar: string;
    service_title_en: string;
    target_country_code: string;
    slot_date_utc: string;
    status: BookingStatus;
    service_price_minor: number;
    commission_bps: number;
    buyer_fee_bps: number;
    requires_draft: number;
    revisions_allowed: number;
    revisions_used: number;
    brief_text: string;
    draft_caption: string | null;
    proof_url: string | null;
    deadline_label_ar: string;
    deadline_label_en: string;
  }[];

  return rows.map((r) => ({
    id: r.id,
    bookingNumber: r.booking_number,
    influencerId: r.influencer_id,
    influencerNameAr: r.influencer_name_ar,
    influencerNameEn: r.influencer_name_en,
    companyName: r.company_name,
    serviceTitleAr: r.service_title_ar,
    serviceTitleEn: r.service_title_en,
    targetCountryCode: r.target_country_code,
    slotDateUtc: r.slot_date_utc,
    status: r.status,
    servicePriceMinor: r.service_price_minor,
    commissionBps: r.commission_bps,
    buyerFeeBps: r.buyer_fee_bps,
    requiresDraft: Boolean(r.requires_draft),
    revisionsAllowed: r.revisions_allowed,
    revisionsUsed: r.revisions_used,
    briefText: r.brief_text,
    draftCaption: r.draft_caption ?? undefined,
    proofUrl: r.proof_url ?? undefined,
    deadlineLabelAr: r.deadline_label_ar,
    deadlineLabelEn: r.deadline_label_en,
  }));
}

export function listChatMessages(db: DatabaseSync): ChatMessage[] {
  const rows = db.prepare('SELECT * FROM chat_messages ORDER BY rowid ASC').all() as {
    id: string;
    sender_name_ar: string;
    sender_name_en: string;
    sender_type: 'company' | 'influencer';
    raw_body: string;
    timestamp_utc: string;
  }[];
  return rows.map((r) => ({
    id: r.id,
    senderNameAr: r.sender_name_ar,
    senderNameEn: r.sender_name_en,
    senderType: r.sender_type,
    rawBody: r.raw_body,
    timestampUtc: r.timestamp_utc,
  }));
}

export function listDisputes(db: DatabaseSync): DisputeRecord[] {
  const rows = db.prepare('SELECT * FROM disputes ORDER BY rowid DESC').all() as {
    id: string;
    booking_number: string;
    company_name: string;
    influencer_name_ar: string;
    influencer_name_en: string;
    amount_frozen_minor: number;
    reason_ar: string;
    reason_en: string;
    evidence_deadline_utc: string;
    resolution_deadline_utc: string;
    decided_by_support: string | null;
    decision_outcome: string | null;
    payout_executed_by_finance: string | null;
  }[];
  return rows.map((r) => ({
    id: r.id,
    bookingNumber: r.booking_number,
    companyName: r.company_name,
    influencerNameAr: r.influencer_name_ar,
    influencerNameEn: r.influencer_name_en,
    amountFrozenMinor: r.amount_frozen_minor,
    reasonAr: r.reason_ar,
    reasonEn: r.reason_en,
    evidenceDeadlineUtc: r.evidence_deadline_utc,
    resolutionDeadlineUtc: r.resolution_deadline_utc,
    decidedBySupport: r.decided_by_support ?? undefined,
    decisionOutcome: r.decision_outcome ?? undefined,
    payoutExecutedByFinance: r.payout_executed_by_finance ?? undefined,
  }));
}

export function listLedgerEntries(db: DatabaseSync): LedgerEntryRow[] {
  const rows = db.prepare('SELECT * FROM ledger_entries ORDER BY rowid DESC').all() as {
    id: string;
    booking_number: string;
    account_code: string;
    direction: 'debit' | 'credit';
    amount_minor: number;
    description_ar: string;
    description_en: string;
    created_at_utc: string;
  }[];
  return rows.map((r) => ({
    id: r.id,
    bookingNumber: r.booking_number,
    accountCode: r.account_code,
    direction: r.direction,
    amountMinor: r.amount_minor,
    descriptionAr: r.description_ar,
    descriptionEn: r.description_en,
    createdAtUtc: r.created_at_utc,
  }));
}

export function insertNotification(
  db: DatabaseSync,
  payload: Omit<NotificationRecord, 'id' | 'isRead' | 'createdAtUtc'>,
): NotificationRecord {
  const record: NotificationRecord = {
    id: `notif-${crypto.randomUUID().slice(0, 8)}`,
    targetRole: payload.targetRole,
    type: payload.type,
    titleAr: payload.titleAr,
    titleEn: payload.titleEn,
    bodyAr: payload.bodyAr,
    bodyEn: payload.bodyEn,
    bookingNumber: payload.bookingNumber,
    isRead: false,
    createdAtUtc: nowUtcLabel(),
  };

  db.prepare(`
    INSERT INTO notifications (
      id, target_role, type, title_ar, title_en, body_ar, body_en,
      booking_number, is_read, created_at_utc
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
  `).run(
    record.id,
    record.targetRole,
    record.type,
    record.titleAr,
    record.titleEn,
    record.bodyAr,
    record.bodyEn,
    record.bookingNumber ?? null,
    record.createdAtUtc,
  );
  return record;
}

export function notifyRoles(
  db: DatabaseSync,
  roles: (UserRole | 'all')[],
  payload: Omit<NotificationRecord, 'id' | 'isRead' | 'createdAtUtc' | 'targetRole'>,
): void {
  for (const targetRole of roles) {
    insertNotification(db, { ...payload, targetRole });
  }
}

export function listNotificationsForRole(db: DatabaseSync, role: UserRole): NotificationRecord[] {
  const rows = db
    .prepare(
      `SELECT * FROM notifications
       WHERE target_role = ? OR target_role = 'all'
       ORDER BY rowid DESC
       LIMIT 60`,
    )
    .all(role) as {
    id: string;
    target_role: UserRole | 'all';
    type: NotificationRecord['type'];
    title_ar: string;
    title_en: string;
    body_ar: string;
    body_en: string;
    booking_number: string | null;
    is_read: number;
    created_at_utc: string;
  }[];

  return rows.map((r) => ({
    id: r.id,
    targetRole: r.target_role,
    type: r.type,
    titleAr: r.title_ar,
    titleEn: r.title_en,
    bodyAr: r.body_ar,
    bodyEn: r.body_en,
    bookingNumber: r.booking_number ?? undefined,
    isRead: Boolean(r.is_read),
    createdAtUtc: r.created_at_utc,
  }));
}

export function markNotificationRead(db: DatabaseSync, id: string, role: UserRole): boolean {
  const res = db
    .prepare(
      `UPDATE notifications
       SET is_read = 1
       WHERE id = ? AND (target_role = ? OR target_role = 'all')`,
    )
    .run(id, role);
  return Number(res.changes) > 0;
}

export function markAllNotificationsRead(db: DatabaseSync, role: UserRole): number {
  const res = db
    .prepare(
      `UPDATE notifications
       SET is_read = 1
       WHERE is_read = 0 AND (target_role = ? OR target_role = 'all')`,
    )
    .run(role);
  return Number(res.changes);
}
