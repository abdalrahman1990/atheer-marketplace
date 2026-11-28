import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import express, { type NextFunction, type Request, type Response } from 'express';
import {
  calculateBookingFinancials,
  calculateCancellationSettlement,
  canBookInCountry,
  canTransitionBooking,
  maskContactDetails,
} from '../src/domain/bookingRules.ts';
import type { AuthUserSession } from '../src/domain/permissions.ts';
import type { BookingStatus, SocialPlatform, UserRole } from '../src/types/miqad.ts';
import {
  findUserByEmail,
  findUserByRole,
  listBookings,
  listChatMessages,
  listCountries,
  listDisputes,
  listInfluencers,
  listLedgerEntries,
  listNotificationsForRole,
  markAllNotificationsRead,
  markNotificationRead,
  notifyRoles,
  nowUtcLabel,
  verifyPassword,
} from './db.ts';

interface AuthTokenPayload {
  userId: string;
  role: UserRole;
  email: string;
  nameAr: string;
  nameEn: string;
  influencerId?: string;
  exp: number;
}

interface AuthenticatedRequest extends Request {
  authUser?: AuthUserSession & { influencerId?: string };
}

const VALID_ROLES: UserRole[] = [
  'company_owner',
  'company_campaign',
  'company_finance',
  'influencer',
  'talent_manager',
  'admin_support',
  'admin_finance',
  'admin_super',
];

const VALID_PLATFORMS: SocialPlatform[] = ['instagram', 'tiktok', 'snapchat', 'youtube', 'x'];

const PAID_BOOKING_STATUSES: BookingStatus[] = [
  'confirmed',
  'draft_submitted',
  'revision_requested',
  'approved',
  'published',
  'completed',
];

function isValidHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function createServerApp(db: DatabaseSync) {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  const secretKey =
    process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
      ? process.env.SESSION_SECRET.trim()
      : crypto.randomBytes(32).toString('hex');

  const signToken = (payload: AuthTokenPayload): string => {
    const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
    const sig = crypto.createHmac('sha256', secretKey).update(body).digest('base64url');
    return `${body}.${sig}`;
  };

  const verifyToken = (token: string): AuthTokenPayload | null => {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [body, sig] = parts;
    if (!body || !sig) return null;
    const expectedSig = crypto.createHmac('sha256', secretKey).update(body).digest('base64url');
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    try {
      const decoded = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as AuthTokenPayload;
      if (!decoded || typeof decoded.exp !== 'number' || decoded.exp < Date.now()) {
        return null;
      }
      if (!VALID_ROLES.includes(decoded.role)) {
        return null;
      }
      return decoded;
    } catch {
      return null;
    }
  };

  const requireAuth = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      res.status(401).json({
        errorAr: 'مطلوب تسجيل الدخول أولاً.',
        errorEn: 'Authentication required.',
      });
      return;
    }
    const token = header.slice('Bearer '.length).trim();
    const payload = verifyToken(token);
    if (!payload) {
      res.status(401).json({
        errorAr: 'جلسة الدخول غير صالحة أو منتهية.',
        errorEn: 'Invalid or expired authentication token.',
      });
      return;
    }
    req.authUser = {
      id: payload.userId,
      email: payload.email,
      nameAr: payload.nameAr,
      nameEn: payload.nameEn,
      role: payload.role,
      influencerId: payload.influencerId,
    };
    next();
  };

  const requireRoles =
    (...allowed: UserRole[]) =>
    (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      if (!req.authUser) {
        res.status(401).json({ errorAr: 'غير مصرح.', errorEn: 'Unauthorized.' });
        return;
      }
      if (!allowed.includes(req.authUser.role)) {
        res.status(403).json({
          errorAr: 'صلاحيات حسابك لا تسمح بتنفيذ هذا الإجراء.',
          errorEn: `Role "${req.authUser.role}" is forbidden from this action.`,
        });
        return;
      }
      next();
    };

  const buildBootstrapPayload = (role: UserRole, locale: 'ar' | 'en' = 'ar') => {
    const countries = listCountries(db);
    const influencers = listInfluencers(db);
    const bookings = listBookings(db);
    const rawMessages = listChatMessages(db);

    const threadBooking = bookings.find((b) => b.bookingNumber === 'AT-2026-1039');
    const isThreadPaid = threadBooking ? PAID_BOOKING_STATUSES.includes(threadBooking.status) : false;

    const messages = rawMessages.map((m) => ({
      ...m,
      rawBody: maskContactDetails(m.rawBody, isThreadPaid, locale).sanitized,
    }));

    const disputes = role.startsWith('admin_') ? listDisputes(db) : [];
    const ledger =
      role === 'admin_finance' || role === 'admin_super' || role === 'company_finance'
        ? listLedgerEntries(db)
        : [];
    const notifications = listNotificationsForRole(db, role);
    const unreadCount = notifications.filter((n) => !n.isRead).length;

    return {
      countries,
      influencers,
      bookings,
      messages,
      isThreadPaid,
      disputes,
      ledger,
      notifications,
      unreadCount,
    };
  };

  // 1. Health Check
  app.get('/api/health', (_req, res) => {
    const counts = db.prepare('SELECT COUNT(*) AS users FROM users').get() as { users: number };
    res.json({
      ok: true,
      service: 'atheer-api',
      database: 'sqlite',
      usersSeeded: counts.users,
      timestampUtc: nowUtcLabel(),
    });
  });

  // 2. Authentication
  app.post('/api/auth/login', (req, res) => {
    const body = (req.body ?? {}) as {
      email?: unknown;
      password?: unknown;
      role?: unknown;
      mode?: unknown;
      locale?: unknown;
    };

    const mode = body.mode === 'demo' ? 'demo' : 'password';
    const locale = body.locale === 'en' ? 'en' : 'ar';

    let user = null;
    if (mode === 'demo') {
      if (typeof body.role === 'string' && VALID_ROLES.includes(body.role as UserRole)) {
        user = findUserByRole(db, body.role as UserRole);
      } else if (typeof body.email === 'string') {
        user = findUserByEmail(db, body.email);
      }
      if (!user) {
        res.status(401).json({
          errorAr: 'لم يتم العثور على الحساب التجريبي.',
          errorEn: 'Demo account not found.',
        });
        return;
      }
    } else {
      if (typeof body.email !== 'string' || typeof body.password !== 'string') {
        res.status(400).json({
          errorAr: 'يرجى إدخال البريد الإلكتروني وكلمة المرور.',
          errorEn: 'Email and password are required.',
        });
        return;
      }
      user = findUserByEmail(db, body.email);
      if (!user || !verifyPassword(body.password, user.passwordHash)) {
        res.status(401).json({
          errorAr: 'بيانات الدخول غير صحيحة.',
          errorEn: 'Invalid email or password.',
        });
        return;
      }
    }

    const sessionUser: AuthUserSession = {
      id: user.id,
      email: user.email,
      nameAr: user.nameAr,
      nameEn: user.nameEn,
      role: user.role,
      avatarUrl: user.avatarUrl,
    };

    const token = signToken({
      userId: user.id,
      role: user.role,
      email: user.email,
      nameAr: user.nameAr,
      nameEn: user.nameEn,
      influencerId: user.influencerId,
      exp: Date.now() + 1000 * 60 * 60 * 12,
    });

    res.json({
      token,
      user: sessionUser,
      bootstrap: buildBootstrapPayload(user.role, locale),
    });
  });

  // 3. Bootstrap
  app.get('/api/bootstrap', requireAuth, (req: AuthenticatedRequest, res) => {
    const locale = req.query.locale === 'en' ? 'en' : 'ar';
    res.json(buildBootstrapPayload(req.authUser!.role, locale));
  });

  // 4. Create Booking (company_owner | company_campaign)
  app.post(
    '/api/bookings',
    requireAuth,
    requireRoles('company_owner', 'company_campaign'),
    (req: AuthenticatedRequest, res) => {
      const body = (req.body ?? {}) as {
        influencerId?: unknown;
        serviceId?: unknown;
        slotId?: unknown;
        targetCountryCode?: unknown;
        briefText?: unknown;
      };

      if (
        typeof body.influencerId !== 'string' ||
        typeof body.serviceId !== 'string' ||
        typeof body.slotId !== 'string' ||
        typeof body.targetCountryCode !== 'string' ||
        typeof body.briefText !== 'string' ||
        body.briefText.trim().length < 5
      ) {
        res.status(400).json({
          errorAr: 'يرجى استكمال بيانات الحجز والموجز (٥ أحرف على الأقل).',
          errorEn: 'Invalid booking payload or brief text too short.',
        });
        return;
      }

      const influencers = listInfluencers(db);
      const influencer = influencers.find((i) => i.id === body.influencerId);
      if (!influencer) {
        res.status(404).json({ errorAr: 'المؤثر غير موجود.', errorEn: 'Influencer not found.' });
        return;
      }

      const service = influencer.services.find((s) => s.id === body.serviceId);
      if (!service) {
        res.status(404).json({ errorAr: 'الخدمة غير موجودة.', errorEn: 'Service not found.' });
        return;
      }

      const slot = influencer.slots.find((s) => s.id === body.slotId);
      if (!slot) {
        res.status(404).json({ errorAr: 'الموعد غير موجود.', errorEn: 'Calendar slot not found.' });
        return;
      }

      const country = listCountries(db).find((c) => c.code === body.targetCountryCode);
      if (!country || !country.isActive) {
        res.status(400).json({
          errorAr: 'الدولة المستهدفة غير مفعلة.',
          errorEn: 'Target country is not active.',
        });
        return;
      }

      const hasLicense = Boolean(influencer.hasValidLicenseForCountry[country.code]);
      if (!canBookInCountry(country.adLicenseRequired, hasLicense)) {
        res.status(400).json({
          errorAr: 'يتطلب الحجز في هذه الدولة رخصة إعلان سارية للمؤثر.',
          errorEn: 'Booking blocked: influencer lacks required ad license for this country.',
        });
        return;
      }

      const bookingId = `bk-${crypto.randomUUID().slice(0, 8)}`;
      const bookingNumber = `AT-2026-${Math.floor(1100 + Math.random() * 8800)}`;

      db.exec('BEGIN');
      try {
        const slotRes = db
          .prepare(
            'UPDATE calendar_slots SET booked_count = booked_count + 1 WHERE id = ? AND influencer_id = ? AND booked_count < capacity',
          )
          .run(slot.id, influencer.id);

        if (Number(slotRes.changes) === 0) {
          db.exec('ROLLBACK');
          res.status(409).json({
            errorAr: 'السعة مكتملة لهذا اليوم، يرجى اختيار موعد آخر.',
            errorEn: 'Slot capacity full; double booking prevented.',
          });
          return;
        }

        db.prepare(`
          INSERT INTO bookings (
            id, booking_number, influencer_id, influencer_name_ar, influencer_name_en,
            company_name, service_title_ar, service_title_en, target_country_code,
            slot_id, slot_date_utc, status, service_price_minor, commission_bps,
            buyer_fee_bps, requires_draft, revisions_allowed, revisions_used,
            brief_text, draft_caption, proof_url, deadline_label_ar, deadline_label_en, created_at_utc
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'requested', ?, ?, ?, ?, ?, 0, ?, NULL, NULL, ?, ?, ?)
        `).run(
          bookingId,
          bookingNumber,
          influencer.id,
          influencer.nameAr,
          influencer.nameEn,
          'Maison Lumière',
          service.titleAr,
          service.titleEn,
          country.code,
          slot.id,
          slot.dateUtc,
          service.priceMinor,
          country.commissionBps,
          country.buyerFeeBps,
          service.requiresDraft ? 1 : 0,
          service.revisionsIncluded,
          body.briefText.trim(),
          'بانتظار رد المؤثر خلال ٤٨ ساعة',
          'Awaiting creator response within 48h',
          nowUtcLabel(),
        );

        notifyRoles(db, ['influencer', 'talent_manager'], {
          type: 'booking',
          titleAr: `طلب حجز جديد ${bookingNumber}`,
          titleEn: `New booking request ${bookingNumber}`,
          bodyAr: `أرسلت شركة Maison Lumière طلب حجز (${service.titleAr}) لتاريخ ${slot.dateUtc}.`,
          bodyEn: `Maison Lumière requested "${service.titleEn}" for ${slot.dateUtc}.`,
          bookingNumber,
        });

        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }

      const created = listBookings(db).find((b) => b.id === bookingId);
      res.status(201).json({
        booking: created,
        bootstrap: buildBootstrapPayload(req.authUser!.role),
      });
    },
  );

  // 5. Creator Responds to Booking (influencer | talent_manager)
  app.post(
    '/api/bookings/:id/respond',
    requireAuth,
    requireRoles('influencer', 'talent_manager'),
    (req: AuthenticatedRequest, res) => {
      const bookingId = req.params.id;
      const decision = (req.body as { decision?: unknown })?.decision;
      if (decision !== 'accept' && decision !== 'counter' && decision !== 'decline') {
        res.status(400).json({ errorAr: 'قرار غير صالح.', errorEn: 'Invalid decision.' });
        return;
      }

      const existing = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId) as
        | {
            id: string;
            booking_number: string;
            status: BookingStatus;
            requires_draft: number;
            revisions_used: number;
            revisions_allowed: number;
            slot_id: string | null;
          }
        | undefined;
      if (!existing) {
        res.status(404).json({ errorAr: 'الحجز غير موجود.', errorEn: 'Booking not found.' });
        return;
      }

      const target: BookingStatus =
        decision === 'accept' ? 'awaiting_payment' : decision === 'counter' ? 'countered' : 'declined';
      const check = canTransitionBooking(existing.status, target, {
        requiresDraft: Boolean(existing.requires_draft),
        revisionsUsed: existing.revisions_used,
        revisionsAllowed: existing.revisions_allowed,
      });
      if (!check.allowed) {
        res.status(409).json({ errorAr: check.reasonAr, errorEn: check.reasonEn });
        return;
      }

      const deadlineAr =
        target === 'awaiting_payment'
          ? 'أمام الشركة ٢٤ ساعة لإتمام الدفع'
          : target === 'countered'
          ? 'عرض مقابل بانتظار موافقة الشركة'
          : 'تم الرفض';
      const deadlineEn =
        target === 'awaiting_payment'
          ? 'Company has 24h to pay'
          : target === 'countered'
          ? 'Counter offer awaiting company'
          : 'Declined';

      db.exec('BEGIN');
      try {
        db.prepare(
          'UPDATE bookings SET status = ?, deadline_label_ar = ?, deadline_label_en = ? WHERE id = ?',
        ).run(target, deadlineAr, deadlineEn, bookingId);

        if (target === 'declined' && existing.slot_id) {
          db.prepare(
            'UPDATE calendar_slots SET booked_count = MAX(0, booked_count - 1) WHERE id = ?',
          ).run(existing.slot_id);
        }

        notifyRoles(db, ['company_owner', 'company_campaign', 'company_finance'], {
          type: 'booking',
          titleAr:
            target === 'awaiting_payment'
              ? `تم قبول الحجز ${existing.booking_number} — بانتظار الدفع`
              : target === 'countered'
              ? `عرض مقابل على الحجز ${existing.booking_number}`
              : `تم رفض الحجز ${existing.booking_number}`,
          titleEn:
            target === 'awaiting_payment'
              ? `Booking ${existing.booking_number} accepted — Awaiting payment`
              : target === 'countered'
              ? `Counter offer on booking ${existing.booking_number}`
              : `Booking ${existing.booking_number} declined`,
          bodyAr: deadlineAr,
          bodyEn: deadlineEn,
          bookingNumber: existing.booking_number,
        });

        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }

      res.json({ bootstrap: buildBootstrapPayload(req.authUser!.role) });
    },
  );

  // 6. Pay Booking into Escrow (company_owner | company_finance)
  app.post(
    '/api/bookings/:id/pay',
    requireAuth,
    requireRoles('company_owner', 'company_finance'),
    (req: AuthenticatedRequest, res) => {
      const bookingId = req.params.id;
      const existing = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId) as
        | {
            id: string;
            booking_number: string;
            status: BookingStatus;
            service_price_minor: number;
            commission_bps: number;
            buyer_fee_bps: number;
            requires_draft: number;
            revisions_used: number;
            revisions_allowed: number;
          }
        | undefined;
      if (!existing) {
        res.status(404).json({ errorAr: 'الحجز غير موجود.', errorEn: 'Booking not found.' });
        return;
      }

      const check = canTransitionBooking(existing.status, 'confirmed', {
        requiresDraft: Boolean(existing.requires_draft),
        revisionsUsed: existing.revisions_used,
        revisionsAllowed: existing.revisions_allowed,
      });
      if (!check.allowed) {
        res.status(409).json({ errorAr: check.reasonAr, errorEn: check.reasonEn });
        return;
      }

      const fin = calculateBookingFinancials(
        existing.service_price_minor,
        existing.commission_bps,
        existing.buyer_fee_bps,
      );
      const deadlineAr = existing.requires_draft
        ? 'يرفع المؤثر المسودة قبل الموعد بـ ٧٢ ساعة'
        : 'خدمة مباشرة بدون مسودة · جاهزة للنشر';
      const deadlineEn = existing.requires_draft
        ? 'Creator submits draft 72h prior'
        : 'No-draft service · ready to publish';

      db.exec('BEGIN');
      try {
        db.prepare(
          'UPDATE bookings SET status = ?, deadline_label_ar = ?, deadline_label_en = ? WHERE id = ?',
        ).run('confirmed', deadlineAr, deadlineEn, bookingId);

        const ts = nowUtcLabel();
        const insertLedger = db.prepare(`
          INSERT OR IGNORE INTO ledger_entries (
            id, idempotency_key, booking_number, account_code, direction,
            amount_minor, description_ar, description_en, created_at_utc
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        insertLedger.run(
          `led-${crypto.randomUUID().slice(0, 8)}`,
          `pay-${existing.id}-debit`,
          existing.booking_number,
          'COMPANY_CLEARING_USD',
          'debit',
          fin.totalChargedMinor,
          `تحصيل مبلغ الحجز (${existing.booking_number})`,
          `Capture booking total (${existing.booking_number})`,
          ts,
        );
        insertLedger.run(
          `led-${crypto.randomUUID().slice(0, 8)}`,
          `pay-${existing.id}-credit`,
          existing.booking_number,
          'ESCROW_HOLDING_USD',
          'credit',
          fin.totalChargedMinor,
          `تجميد مبلغ الضمان حتى اكتمال التنفيذ (${existing.booking_number})`,
          `Hold escrow funds until completion (${existing.booking_number})`,
          ts,
        );

        notifyRoles(db, ['influencer', 'talent_manager', 'admin_finance', 'admin_super'], {
          type: 'payment',
          titleAr: `تم تأكيد الدفع في الضمان للحجز ${existing.booking_number}`,
          titleEn: `Escrow funded for booking ${existing.booking_number}`,
          bodyAr: 'تم تأكيد الحجز وإتاحة المحادثة المباشرة ورفع المسودة.',
          bodyEn: 'Booking confirmed; direct messaging and deliverable workflow unlocked.',
          bookingNumber: existing.booking_number,
        });

        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }

      res.json({ bootstrap: buildBootstrapPayload(req.authUser!.role) });
    },
  );

  // 7. Submit Deliverable Draft or Proof URL (influencer | talent_manager)
  app.post(
    '/api/bookings/:id/deliverable',
    requireAuth,
    requireRoles('influencer', 'talent_manager'),
    (req: AuthenticatedRequest, res) => {
      const bookingId = req.params.id;
      const body = (req.body ?? {}) as { type?: unknown; payload?: unknown };
      if ((body.type !== 'draft' && body.type !== 'proof') || typeof body.payload !== 'string') {
        res.status(400).json({ errorAr: 'بيانات التسليم غير صالحة.', errorEn: 'Invalid deliverable payload.' });
        return;
      }

      const trimmed = body.payload.trim();
      if (!trimmed) {
        res.status(400).json({ errorAr: 'يرجى إدخال المحتوى المطلوب.', errorEn: 'Payload cannot be empty.' });
        return;
      }

      if (body.type === 'proof' && !isValidHttpUrl(trimmed)) {
        res.status(400).json({
          errorAr: 'رابط الإثبات يجب أن يبدأ بـ http:// أو https://.',
          errorEn: 'Proof URL must be a valid http(s) URL.',
        });
        return;
      }

      const existing = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId) as
        | {
            id: string;
            booking_number: string;
            status: BookingStatus;
            requires_draft: number;
            revisions_used: number;
            revisions_allowed: number;
          }
        | undefined;
      if (!existing) {
        res.status(404).json({ errorAr: 'الحجز غير موجود.', errorEn: 'Booking not found.' });
        return;
      }

      const target: BookingStatus = body.type === 'draft' ? 'draft_submitted' : 'published';
      const check = canTransitionBooking(existing.status, target, {
        requiresDraft: Boolean(existing.requires_draft),
        revisionsUsed: existing.revisions_used,
        revisionsAllowed: existing.revisions_allowed,
      });
      if (!check.allowed) {
        res.status(409).json({ errorAr: check.reasonAr, errorEn: check.reasonEn });
        return;
      }

      const deadlineAr =
        body.type === 'draft'
          ? 'مهلة مراجعة الشركة ٤٨ ساعة'
          : 'تأكيد تلقائي خلال ٧٢ ساعة ما لم يُفتح نزاع';
      const deadlineEn =
        body.type === 'draft'
          ? '48h company review window'
          : '72h auto-complete window unless disputed';

      db.exec('BEGIN');
      try {
        if (body.type === 'draft') {
          db.prepare(
            'UPDATE bookings SET status = ?, draft_caption = ?, deadline_label_ar = ?, deadline_label_en = ? WHERE id = ?',
          ).run(target, trimmed, deadlineAr, deadlineEn, bookingId);
        } else {
          db.prepare(
            'UPDATE bookings SET status = ?, proof_url = ?, deadline_label_ar = ?, deadline_label_en = ? WHERE id = ?',
          ).run(target, trimmed, deadlineAr, deadlineEn, bookingId);
        }

        notifyRoles(db, ['company_owner', 'company_campaign'], {
          type: body.type === 'draft' ? 'draft' : 'booking',
          titleAr:
            body.type === 'draft'
              ? `تم رفع مسودة الإعلان للحجز ${existing.booking_number}`
              : `تم نشر الإعلان وإرفاق الإثبات — ${existing.booking_number}`,
          titleEn:
            body.type === 'draft'
              ? `Ad draft uploaded for ${existing.booking_number}`
              : `Ad published with proof — ${existing.booking_number}`,
          bodyAr: deadlineAr,
          bodyEn: deadlineEn,
          bookingNumber: existing.booking_number,
        });

        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }

      res.json({ bootstrap: buildBootstrapPayload(req.authUser!.role) });
    },
  );

  // 8. Review Draft (company_owner | company_campaign)
  app.post(
    '/api/bookings/:id/review-draft',
    requireAuth,
    requireRoles('company_owner', 'company_campaign'),
    (req: AuthenticatedRequest, res) => {
      const bookingId = req.params.id;
      const action = (req.body as { action?: unknown })?.action;
      if (action !== 'approve' && action !== 'revise') {
        res.status(400).json({ errorAr: 'إجراء غير صالح.', errorEn: 'Invalid review action.' });
        return;
      }

      const existing = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId) as
        | {
            id: string;
            booking_number: string;
            status: BookingStatus;
            requires_draft: number;
            revisions_used: number;
            revisions_allowed: number;
          }
        | undefined;
      if (!existing) {
        res.status(404).json({ errorAr: 'الحجز غير موجود.', errorEn: 'Booking not found.' });
        return;
      }

      const target: BookingStatus = action === 'approve' ? 'approved' : 'revision_requested';
      const check = canTransitionBooking(existing.status, target, {
        requiresDraft: Boolean(existing.requires_draft),
        revisionsUsed: existing.revisions_used,
        revisionsAllowed: existing.revisions_allowed,
      });
      if (!check.allowed) {
        res.status(409).json({ errorAr: check.reasonAr, errorEn: check.reasonEn });
        return;
      }

      const nextRevisions = action === 'revise' ? existing.revisions_used + 1 : existing.revisions_used;
      const deadlineAr =
        action === 'approve'
          ? 'معتمدة وجاهزة للنشر الخارجي مع الإفصاح'
          : 'بانتظار رفع النسخة المعدلة من المؤثر';
      const deadlineEn =
        action === 'approve'
          ? 'Approved & ready for external publish with disclosure'
          : 'Awaiting revised draft from creator';

      db.exec('BEGIN');
      try {
        db.prepare(
          'UPDATE bookings SET status = ?, revisions_used = ?, deadline_label_ar = ?, deadline_label_en = ? WHERE id = ?',
        ).run(target, nextRevisions, deadlineAr, deadlineEn, bookingId);

        notifyRoles(db, ['influencer', 'talent_manager'], {
          type: 'draft',
          titleAr:
            action === 'approve'
              ? `تم اعتماد مسودة الحجز ${existing.booking_number}`
              : `طُلب تعديل مسودة الحجز ${existing.booking_number}`,
          titleEn:
            action === 'approve'
              ? `Draft approved for ${existing.booking_number}`
              : `Revision requested for ${existing.booking_number}`,
          bodyAr: deadlineAr,
          bodyEn: deadlineEn,
          bookingNumber: existing.booking_number,
        });

        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }

      res.json({ bootstrap: buildBootstrapPayload(req.authUser!.role) });
    },
  );

  // 9. Complete Booking & Release Escrow (company_owner | company_campaign | admin_support | admin_super)
  app.post(
    '/api/bookings/:id/complete',
    requireAuth,
    requireRoles('company_owner', 'company_campaign', 'admin_support', 'admin_super'),
    (req: AuthenticatedRequest, res) => {
      const bookingId = req.params.id;
      const existing = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId) as
        | {
            id: string;
            booking_number: string;
            status: BookingStatus;
            service_price_minor: number;
            commission_bps: number;
            buyer_fee_bps: number;
            requires_draft: number;
            revisions_used: number;
            revisions_allowed: number;
          }
        | undefined;
      if (!existing) {
        res.status(404).json({ errorAr: 'الحجز غير موجود.', errorEn: 'Booking not found.' });
        return;
      }

      const check = canTransitionBooking(existing.status, 'completed', {
        requiresDraft: Boolean(existing.requires_draft),
        revisionsUsed: existing.revisions_used,
        revisionsAllowed: existing.revisions_allowed,
      });
      if (!check.allowed) {
        res.status(409).json({ errorAr: check.reasonAr, errorEn: check.reasonEn });
        return;
      }

      const fin = calculateBookingFinancials(
        existing.service_price_minor,
        existing.commission_bps,
        existing.buyer_fee_bps,
      );

      db.exec('BEGIN');
      try {
        db.prepare(
          'UPDATE bookings SET status = ?, deadline_label_ar = ?, deadline_label_en = ? WHERE id = ?',
        ).run(
          'completed',
          'مكتمل · تم تحرير الصرف للمؤثر',
          'Completed · Payout scheduled to creator',
          bookingId,
        );

        const ts = nowUtcLabel();
        const insertLedger = db.prepare(`
          INSERT OR IGNORE INTO ledger_entries (
            id, idempotency_key, booking_number, account_code, direction,
            amount_minor, description_ar, description_en, created_at_utc
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        insertLedger.run(
          `led-${crypto.randomUUID().slice(0, 8)}`,
          `complete-${existing.id}-debit`,
          existing.booking_number,
          'ESCROW_HOLDING_USD',
          'debit',
          fin.totalChargedMinor,
          `تحرير الضمان عند إتمام الحجز (${existing.booking_number})`,
          `Release escrow on completion (${existing.booking_number})`,
          ts,
        );
        insertLedger.run(
          `led-${crypto.randomUUID().slice(0, 8)}`,
          `complete-${existing.id}-inf`,
          existing.booking_number,
          'INFLUENCER_PAYABLE_USD',
          'credit',
          fin.influencerNetMinor,
          `صافي مستحق المؤثر (${existing.booking_number})`,
          `Creator net payable (${existing.booking_number})`,
          ts,
        );
        insertLedger.run(
          `led-${crypto.randomUUID().slice(0, 8)}`,
          `complete-${existing.id}-rev`,
          existing.booking_number,
          'PLATFORM_REVENUE_USD',
          'credit',
          fin.platformTotalMinor,
          `عمولة المنصة ورسم الشركة (${existing.booking_number})`,
          `Platform commission & buyer fee (${existing.booking_number})`,
          ts,
        );

        notifyRoles(db, ['influencer', 'admin_finance', 'company_owner'], {
          type: 'payment',
          titleAr: `اكتمل الحجز ${existing.booking_number} وتحرير الصرف`,
          titleEn: `Booking ${existing.booking_number} completed & payout released`,
          bodyAr: 'تم ترحيل القيود المحاسبية النهائية إلى دفتر القيد المزدوج.',
          bodyEn: 'Final balanced settlement posted to the double-entry ledger.',
          bookingNumber: existing.booking_number,
        });

        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }

      res.json({ bootstrap: buildBootstrapPayload(req.authUser!.role) });
    },
  );

  // 10. Cancel Booking with Policy Enforcement
  app.post(
    '/api/bookings/:id/cancel',
    requireAuth,
    requireRoles('company_owner', 'company_finance', 'influencer', 'admin_super'),
    (req: AuthenticatedRequest, res) => {
      const bookingId = req.params.id;
      const daysBeforeSlotRaw = (req.body as { daysBeforeSlot?: unknown })?.daysBeforeSlot;
      const daysBeforeSlot =
        typeof daysBeforeSlotRaw === 'number' && Number.isFinite(daysBeforeSlotRaw)
          ? daysBeforeSlotRaw
          : 5;

      const existing = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId) as
        | {
            id: string;
            booking_number: string;
            status: BookingStatus;
            service_price_minor: number;
            commission_bps: number;
            buyer_fee_bps: number;
            requires_draft: number;
            revisions_used: number;
            revisions_allowed: number;
            draft_caption: string | null;
            slot_id: string | null;
          }
        | undefined;
      if (!existing) {
        res.status(404).json({ errorAr: 'الحجز غير موجود.', errorEn: 'Booking not found.' });
        return;
      }

      const cancelledBy = req.authUser!.role === 'influencer' ? 'influencer' : 'company';
      const settlement = calculateCancellationSettlement({
        servicePriceMinor: existing.service_price_minor,
        commissionBps: existing.commission_bps,
        buyerFeeBps: existing.buyer_fee_bps,
        cancelledBy,
        daysBeforeSlot,
        hasDraftSubmitted: Boolean(existing.draft_caption),
        isPublished: existing.status === 'published' || existing.status === 'completed',
      });

      if (!settlement.allowed) {
        res.status(409).json({
          errorAr: 'لا يمكن إلغاء الحجز بعد النشر.',
          errorEn: 'Booking cannot be cancelled after publication.',
        });
        return;
      }

      const check = canTransitionBooking(existing.status, 'cancelled', {
        requiresDraft: Boolean(existing.requires_draft),
        revisionsUsed: existing.revisions_used,
        revisionsAllowed: existing.revisions_allowed,
      });
      if (!check.allowed) {
        res.status(409).json({ errorAr: check.reasonAr, errorEn: check.reasonEn });
        return;
      }

      db.exec('BEGIN');
      try {
        db.prepare(
          'UPDATE bookings SET status = ?, deadline_label_ar = ?, deadline_label_en = ? WHERE id = ?',
        ).run(
          'cancelled',
          `ملغي (استرداد ${settlement.refundPercent}٪)`,
          `Cancelled (${settlement.refundPercent}% refund)`,
          bookingId,
        );

        if (existing.slot_id) {
          db.prepare(
            'UPDATE calendar_slots SET booked_count = MAX(0, booked_count - 1) WHERE id = ?',
          ).run(existing.slot_id);
        }

        notifyRoles(
          db,
          cancelledBy === 'influencer'
            ? ['company_owner', 'company_finance']
            : ['influencer', 'talent_manager'],
          {
            type: 'booking',
            titleAr: `تم إلغاء الحجز ${existing.booking_number}`,
            titleEn: `Booking ${existing.booking_number} cancelled`,
            bodyAr: `نسبة الاسترداد المحسوبة وفق السياسة: ${settlement.refundPercent}٪.`,
            bodyEn: `Policy settlement refund rate: ${settlement.refundPercent}%.`,
            bookingNumber: existing.booking_number,
          },
        );

        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }

      res.json({ settlement, bootstrap: buildBootstrapPayload(req.authUser!.role) });
    },
  );

  // 11. Influencer Workspace Mutations (influencer | talent_manager)
  app.post(
    '/api/influencer/slots',
    requireAuth,
    requireRoles('influencer', 'talent_manager'),
    (req: AuthenticatedRequest, res) => {
      const body = (req.body ?? {}) as {
        dateUtc?: unknown;
        windowUtc?: unknown;
        capacity?: unknown;
      };
      if (
        typeof body.dateUtc !== 'string' ||
        typeof body.windowUtc !== 'string' ||
        typeof body.capacity !== 'number' ||
        !Number.isInteger(body.capacity) ||
        body.capacity < 1 ||
        body.capacity > 20
      ) {
        res.status(400).json({ errorAr: 'بيانات الموعد غير صالحة.', errorEn: 'Invalid slot parameters.' });
        return;
      }

      const infId = req.authUser?.influencerId ?? 'inf-1';
      db.prepare(
        'INSERT INTO calendar_slots (id, influencer_id, date_utc, window_utc, capacity, booked_count) VALUES (?, ?, ?, ?, ?, 0)',
      ).run(`slot-${crypto.randomUUID().slice(0, 8)}`, infId, body.dateUtc.trim(), body.windowUtc.trim(), body.capacity);

      res.status(201).json({ bootstrap: buildBootstrapPayload(req.authUser!.role) });
    },
  );

  app.post(
    '/api/influencer/services',
    requireAuth,
    requireRoles('influencer', 'talent_manager'),
    (req: AuthenticatedRequest, res) => {
      const body = (req.body ?? {}) as {
        titleAr?: unknown;
        titleEn?: unknown;
        priceUsd?: unknown;
        requiresDraft?: unknown;
      };
      if (
        typeof body.titleAr !== 'string' ||
        typeof body.titleEn !== 'string' ||
        typeof body.priceUsd !== 'number' ||
        !Number.isFinite(body.priceUsd) ||
        body.priceUsd <= 0 ||
        typeof body.requiresDraft !== 'boolean'
      ) {
        res.status(400).json({ errorAr: 'بيانات الخدمة غير صالحة.', errorEn: 'Invalid service payload.' });
        return;
      }

      const infId = req.authUser?.influencerId ?? 'inf-1';
      db.prepare(`
        INSERT INTO ad_services (
          id, influencer_id, title_ar, title_en, platform, ad_format_ar, ad_format_en,
          price_minor, revisions_included, requires_draft, retention_hours
        ) VALUES (?, ?, ?, ?, 'instagram', ?, ?, ?, ?, ?, 24)
      `).run(
        `srv-${crypto.randomUUID().slice(0, 8)}`,
        infId,
        body.titleAr.trim(),
        body.titleEn.trim(),
        body.requiresDraft ? 'إعلان بمسودة' : 'إعلان مباشر',
        body.requiresDraft ? 'Drafted Ad' : 'Direct Ad',
        Math.round(body.priceUsd * 100),
        body.requiresDraft ? 2 : 0,
        body.requiresDraft ? 1 : 0,
      );

      res.status(201).json({ bootstrap: buildBootstrapPayload(req.authUser!.role) });
    },
  );

  app.post(
    '/api/influencer/photos',
    requireAuth,
    requireRoles('influencer', 'talent_manager'),
    (req: AuthenticatedRequest, res) => {
      const infId = req.authUser?.influencerId ?? 'inf-1';
      const url = '/src/assets/images/brand_editorial_banner_1795665662567.jpg';

      db.exec('BEGIN');
      try {
        db.prepare(
          'INSERT INTO influencer_photos (id, influencer_id, url, status) VALUES (?, ?, ?, ?)',
        ).run(`ph-${crypto.randomUUID().slice(0, 8)}`, infId, url, 'pending');

        notifyRoles(db, ['admin_support', 'admin_super'], {
          type: 'moderation',
          titleAr: 'صورة جديدة بانتظار المراجعة — ليان العتيبي',
          titleEn: 'New creator photo pending review — Layan Al-Otaibi',
          bodyAr: 'تم رفع صورة جديدة للمعرض وبانتظار موافقة فريق الدعم.',
          bodyEn: 'A new gallery photo was submitted for moderation approval.',
        });
        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }

      res.status(201).json({ bootstrap: buildBootstrapPayload(req.authUser!.role) });
    },
  );

  app.post(
    '/api/influencer/accounts',
    requireAuth,
    requireRoles('influencer', 'talent_manager'),
    (req: AuthenticatedRequest, res) => {
      const body = (req.body ?? {}) as {
        platform?: unknown;
        handle?: unknown;
        followers?: unknown;
      };
      if (
        typeof body.platform !== 'string' ||
        !VALID_PLATFORMS.includes(body.platform as SocialPlatform) ||
        typeof body.handle !== 'string' ||
        !body.handle.trim() ||
        typeof body.followers !== 'number' ||
        !Number.isFinite(body.followers) ||
        body.followers < 0
      ) {
        res.status(400).json({ errorAr: 'بيانات الحساب غير صالحة.', errorEn: 'Invalid social account data.' });
        return;
      }

      const infId = req.authUser?.influencerId ?? 'inf-1';
      db.exec('BEGIN');
      try {
        db.prepare(
          'INSERT INTO social_accounts (id, influencer_id, platform, handle, followers, verified) VALUES (?, ?, ?, ?, ?, 1)',
        ).run(
          `sa-${crypto.randomUUID().slice(0, 8)}`,
          infId,
          body.platform,
          body.handle.trim(),
          Math.round(body.followers),
        );
        db.prepare(
          'UPDATE influencers SET followers_total = followers_total + ? WHERE id = ?',
        ).run(Math.round(body.followers), infId);
        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }

      res.status(201).json({ bootstrap: buildBootstrapPayload(req.authUser!.role) });
    },
  );

  app.post(
    '/api/influencer/licenses',
    requireAuth,
    requireRoles('influencer', 'talent_manager'),
    (req: AuthenticatedRequest, res) => {
      const body = (req.body ?? {}) as {
        countryCode?: unknown;
        licenseNumber?: unknown;
      };
      if (
        typeof body.countryCode !== 'string' ||
        typeof body.licenseNumber !== 'string' ||
        !body.licenseNumber.trim()
      ) {
        res.status(400).json({ errorAr: 'رقم الرخصة والدولة مطلوبان.', errorEn: 'Country code and license number are required.' });
        return;
      }

      const infId = req.authUser?.influencerId ?? 'inf-1';
      const row = db.prepare('SELECT licenses_json FROM influencers WHERE id = ?').get(infId) as
        | { licenses_json: string }
        | undefined;
      if (!row) {
        res.status(404).json({ errorAr: 'الملف غير موجود.', errorEn: 'Influencer not found.' });
        return;
      }

      const licenses = JSON.parse(row.licenses_json) as Record<string, boolean>;
      licenses[body.countryCode.trim().toUpperCase()] = true;

      db.exec('BEGIN');
      try {
        db.prepare('UPDATE influencers SET license_number = ?, licenses_json = ? WHERE id = ?').run(
          body.licenseNumber.trim(),
          JSON.stringify(licenses),
          infId,
        );

        notifyRoles(db, ['admin_support', 'admin_super'], {
          type: 'moderation',
          titleAr: `تحديث رخصة إعلان (${body.countryCode.toUpperCase()})`,
          titleEn: `Ad license updated (${body.countryCode.toUpperCase()})`,
          bodyAr: `رقم الرخصة المسجل: ${body.licenseNumber.trim()}`,
          bodyEn: `Submitted license number: ${body.licenseNumber.trim()}`,
        });
        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }

      res.json({ bootstrap: buildBootstrapPayload(req.authUser!.role) });
    },
  );

  // 12. Chat Messages (server-side masking + notifications)
  app.post('/api/messages', requireAuth, (req: AuthenticatedRequest, res) => {
    const body = (req.body ?? {}) as { rawBody?: unknown; locale?: unknown };
    if (typeof body.rawBody !== 'string' || !body.rawBody.trim()) {
      res.status(400).json({ errorAr: 'نص الرسالة مطلوب.', errorEn: 'Message body is required.' });
      return;
    }

    const locale = body.locale === 'en' ? 'en' : 'ar';
    const isCompany = req.authUser!.role.startsWith('company_');
    const senderType = isCompany ? 'company' : 'influencer';

    db.exec('BEGIN');
    try {
      db.prepare(`
        INSERT INTO chat_messages (
          id, booking_number, sender_name_ar, sender_name_en, sender_type, raw_body, timestamp_utc
        ) VALUES (?, 'AT-2026-1039', ?, ?, ?, ?, ?)
      `).run(
        `msg-${crypto.randomUUID().slice(0, 8)}`,
        req.authUser!.nameAr,
        req.authUser!.nameEn,
        senderType,
        body.rawBody.trim(),
        nowUtcLabel(),
      );

      notifyRoles(
        db,
        isCompany ? ['influencer', 'talent_manager'] : ['company_owner', 'company_campaign'],
        {
          type: 'message',
          titleAr: `رسالة جديدة من ${req.authUser!.nameAr}`,
          titleEn: `New message from ${req.authUser!.nameEn}`,
          bodyAr: 'تم استلام رسالة في محادثة الحجز AT-2026-1039.',
          bodyEn: 'New message received in booking thread AT-2026-1039.',
          bookingNumber: 'AT-2026-1039',
        },
      );
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    res.status(201).json({ bootstrap: buildBootstrapPayload(req.authUser!.role, locale) });
  });

  // 13. Notifications Endpoints (all authenticated roles, scoped to own role)
  app.get('/api/notifications', requireAuth, (req: AuthenticatedRequest, res) => {
    const notifications = listNotificationsForRole(db, req.authUser!.role);
    res.json({
      notifications,
      unreadCount: notifications.filter((n) => !n.isRead).length,
    });
  });

  app.post('/api/notifications/:id/read', requireAuth, (req: AuthenticatedRequest, res) => {
    const updated = markNotificationRead(db, req.params.id, req.authUser!.role);
    if (!updated) {
      res.status(404).json({ errorAr: 'الإشعار غير موجود.', errorEn: 'Notification not found.' });
      return;
    }
    const notifications = listNotificationsForRole(db, req.authUser!.role);
    res.json({
      notifications,
      unreadCount: notifications.filter((n) => !n.isRead).length,
    });
  });

  app.post('/api/notifications/read-all', requireAuth, (req: AuthenticatedRequest, res) => {
    markAllNotificationsRead(db, req.authUser!.role);
    const notifications = listNotificationsForRole(db, req.authUser!.role);
    res.json({
      notifications,
      unreadCount: 0,
    });
  });

  // 14. Admin Endpoints (with strict duty segregation)
  app.post(
    '/api/admin/creators/:id/approve',
    requireAuth,
    requireRoles('admin_support', 'admin_super'),
    (req: AuthenticatedRequest, res) => {
      const infId = req.params.id;
      const inf = db.prepare('SELECT id, country_code, licenses_json, name_ar, name_en FROM influencers WHERE id = ?').get(infId) as
        | { id: string; country_code: string; licenses_json: string; name_ar: string; name_en: string }
        | undefined;
      if (!inf) {
        res.status(404).json({ errorAr: 'المؤثر غير موجود.', errorEn: 'Creator not found.' });
        return;
      }

      const licenses = JSON.parse(inf.licenses_json) as Record<string, boolean>;
      licenses[inf.country_code] = true;

      db.exec('BEGIN');
      try {
        db.prepare(
          'UPDATE influencers SET profile_status = ?, kyc_verified = 1, licenses_json = ? WHERE id = ?',
        ).run('approved', JSON.stringify(licenses), infId);
        db.prepare('UPDATE influencer_photos SET status = ? WHERE influencer_id = ?').run('approved', infId);

        notifyRoles(db, ['influencer', 'talent_manager'], {
          type: 'moderation',
          titleAr: `تم اعتماد ملف ${inf.name_ar} وتفعيل الظهور`,
          titleEn: `${inf.name_en} profile & KYC approved`,
          bodyAr: 'الملف والصور ورخصة الإعلان معتمدة الآن في البحث العام.',
          bodyEn: 'Profile, photos, and ad license are now live in marketplace search.',
        });
        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }

      res.json({ bootstrap: buildBootstrapPayload(req.authUser!.role) });
    },
  );

  app.post(
    '/api/admin/photos/:id/approve',
    requireAuth,
    requireRoles('admin_support', 'admin_super'),
    (req: AuthenticatedRequest, res) => {
      const photoId = req.params.id;
      const change = db
        .prepare('UPDATE influencer_photos SET status = ? WHERE id = ?')
        .run('approved', photoId);
      if (Number(change.changes) === 0) {
        res.status(404).json({ errorAr: 'الصورة غير موجودة.', errorEn: 'Photo not found.' });
        return;
      }

      notifyRoles(db, ['influencer', 'talent_manager'], {
        type: 'moderation',
        titleAr: 'تم اعتماد الصورة الجديدة في المعرض',
        titleEn: 'Gallery photo approved by Support',
        bodyAr: 'ظهرت الصورة المعتمدة الآن في ملفك العام للشركات.',
        bodyEn: 'Your uploaded photo is now visible on your public profile.',
      });

      res.json({ bootstrap: buildBootstrapPayload(req.authUser!.role) });
    },
  );

  app.post(
    '/api/admin/disputes/:id/decide',
    requireAuth,
    requireRoles('admin_support', 'admin_super'),
    (req: AuthenticatedRequest, res) => {
      const disputeId = req.params.id;
      const outcome = (req.body as { outcome?: unknown })?.outcome;
      if (typeof outcome !== 'string' || !outcome.trim()) {
        res.status(400).json({ errorAr: 'نص القرار مطلوب.', errorEn: 'Dispute outcome is required.' });
        return;
      }

      const dispute = db.prepare('SELECT id, booking_number FROM disputes WHERE id = ?').get(disputeId) as
        | { id: string; booking_number: string }
        | undefined;
      if (!dispute) {
        res.status(404).json({ errorAr: 'النزاع غير موجود.', errorEn: 'Dispute not found.' });
        return;
      }

      db.exec('BEGIN');
      try {
        db.prepare(
          'UPDATE disputes SET decided_by_support = ?, decision_outcome = ? WHERE id = ?',
        ).run(req.authUser!.nameAr, outcome.trim(), disputeId);

        notifyRoles(db, ['admin_finance', 'company_owner', 'influencer'], {
          type: 'dispute',
          titleAr: `صدر قرار الدعم في النزاع ${dispute.booking_number}`,
          titleEn: `Support decision issued for dispute ${dispute.booking_number}`,
          bodyAr: outcome.trim(),
          bodyEn: outcome.trim(),
          bookingNumber: dispute.booking_number,
        });
        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }

      res.json({ bootstrap: buildBootstrapPayload(req.authUser!.role) });
    },
  );

  app.post(
    '/api/admin/disputes/:id/execute-payout',
    requireAuth,
    requireRoles('admin_finance', 'admin_super'),
    (req: AuthenticatedRequest, res) => {
      const disputeId = req.params.id;
      const dispute = db
        .prepare('SELECT id, booking_number, amount_frozen_minor, decided_by_support FROM disputes WHERE id = ?')
        .get(disputeId) as
        | {
            id: string;
            booking_number: string;
            amount_frozen_minor: number;
            decided_by_support: string | null;
          }
        | undefined;
      if (!dispute) {
        res.status(404).json({ errorAr: 'النزاع غير موجود.', errorEn: 'Dispute not found.' });
        return;
      }
      if (!dispute.decided_by_support) {
        res.status(409).json({
          errorAr: 'يجب اعتماد قرار النزاع من الدعم أولاً قبل تنفيذ الصرف.',
          errorEn: 'Duty segregation check: Support decision required before payout execution.',
        });
        return;
      }

      db.exec('BEGIN');
      try {
        db.prepare('UPDATE disputes SET payout_executed_by_finance = ? WHERE id = ?').run(
          req.authUser!.nameAr,
          disputeId,
        );

        const ts = nowUtcLabel();
        const insertLedger = db.prepare(`
          INSERT OR IGNORE INTO ledger_entries (
            id, idempotency_key, booking_number, account_code, direction,
            amount_minor, description_ar, description_en, created_at_utc
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        insertLedger.run(
          `led-${crypto.randomUUID().slice(0, 8)}`,
          `dispute-${dispute.id}-debit`,
          dispute.booking_number,
          'ESCROW_HOLDING_USD',
          'debit',
          dispute.amount_frozen_minor,
          `تنفيذ تسوية النزاع (${dispute.booking_number})`,
          `Execute dispute settlement (${dispute.booking_number})`,
          ts,
        );
        insertLedger.run(
          `led-${crypto.randomUUID().slice(0, 8)}`,
          `dispute-${dispute.id}-credit`,
          dispute.booking_number,
          'DISPUTE_SETTLEMENT_OUT',
          'credit',
          dispute.amount_frozen_minor,
          `صرف واسترداد تسوية النزاع (${dispute.booking_number})`,
          `Dispute refund & payout disbursement (${dispute.booking_number})`,
          ts,
        );

        notifyRoles(db, ['admin_super', 'company_finance', 'influencer'], {
          type: 'payment',
          titleAr: `تم تنفيذ تسوية النزاع المالية — ${dispute.booking_number}`,
          titleEn: `Dispute payout executed — ${dispute.booking_number}`,
          bodyAr: 'تم قيد التحويل البنكي والاسترداد في دفتر القيد المزدوج.',
          bodyEn: 'Settlement disbursement and refund recorded in double-entry ledger.',
          bookingNumber: dispute.booking_number,
        });
        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }

      res.json({ bootstrap: buildBootstrapPayload(req.authUser!.role) });
    },
  );

  app.patch(
    '/api/admin/countries/:code',
    requireAuth,
    requireRoles('admin_super'),
    (req: AuthenticatedRequest, res) => {
      const code = req.params.code.toUpperCase();
      const body = (req.body ?? {}) as {
        commissionBps?: unknown;
        buyerFeeBps?: unknown;
      };
      if (
        typeof body.commissionBps !== 'number' ||
        typeof body.buyerFeeBps !== 'number' ||
        !Number.isInteger(body.commissionBps) ||
        !Number.isInteger(body.buyerFeeBps) ||
        body.commissionBps < 0 ||
        body.commissionBps > 5000 ||
        body.buyerFeeBps < 0 ||
        body.buyerFeeBps > 3000
      ) {
        res.status(400).json({ errorAr: 'نسب الرسوم غير صالحة.', errorEn: 'Invalid fee basis points.' });
        return;
      }

      const change = db
        .prepare('UPDATE countries SET commission_bps = ?, buyer_fee_bps = ? WHERE code = ?')
        .run(body.commissionBps, body.buyerFeeBps, code);
      if (Number(change.changes) === 0) {
        res.status(404).json({ errorAr: 'الدولة غير موجودة.', errorEn: 'Country not found.' });
        return;
      }

      notifyRoles(db, ['admin_finance', 'admin_super'], {
        type: 'moderation',
        titleAr: `تم تحديث رسوم دولة ${code}`,
        titleEn: `Country fee schedule updated for ${code}`,
        bodyAr: `عمولة المنصة: ${(body.commissionBps / 100).toFixed(1)}% · رسم الشركة: ${(body.buyerFeeBps / 100).toFixed(1)}%`,
        bodyEn: `Commission: ${(body.commissionBps / 100).toFixed(1)}% · Buyer Fee: ${(body.buyerFeeBps / 100).toFixed(1)}%`,
      });

      res.json({ bootstrap: buildBootstrapPayload(req.authUser!.role) });
    },
  );

  return app;
}
