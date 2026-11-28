import React, { useState } from 'react';
import { CheckCircle2, Play } from 'lucide-react';
import { motion } from 'motion/react';
import { Icon3DAdminCube, Icon3DCalendar, Icon3DEscrow, Icon3DRocket } from './Icons3D';
import { HoverLiftCard, ScreenTransition, StaggerItem, StaggerList } from './MotionPrimitives';
import {
  calculateBookingFinancials,
  calculateCancellationSettlement,
  canBookInCountry,
  canTransitionBooking,
  maskContactDetails,
} from '../domain/bookingRules';
import { t } from '../i18n/strings';
import type { Locale } from '../types/miqad';

interface ArchitectureBlueprintViewProps {
  locale: Locale;
}

interface TestResult {
  nameAr: string;
  nameEn: string;
  passed: boolean;
  detail: string;
}

export const ArchitectureBlueprintView: React.FC<ArchitectureBlueprintViewProps> = ({
  locale,
}) => {
  const [testResults, setTestResults] = useState<TestResult[] | null>(null);

  const runVerificationSuite = () => {
    const fin = calculateBookingFinancials(100000, 1500, 500);
    const cancel7d = calculateCancellationSettlement({
      servicePriceMinor: 100000,
      commissionBps: 1500,
      buyerFeeBps: 500,
      cancelledBy: 'company',
      daysBeforeSlot: 5,
      hasDraftSubmitted: false,
      isPublished: false,
    });
    const postPublishCancel = calculateCancellationSettlement({
      servicePriceMinor: 100000,
      commissionBps: 1500,
      buyerFeeBps: 500,
      cancelledBy: 'company',
      daysBeforeSlot: 1,
      hasDraftSubmitted: true,
      isPublished: true,
    });
    const noDraftTransition = canTransitionBooking('confirmed', 'published', {
      requiresDraft: false,
      revisionsUsed: 0,
      revisionsAllowed: 0,
    });
    const illegalSkip = canTransitionBooking('confirmed', 'published', {
      requiresDraft: true,
      revisionsUsed: 0,
      revisionsAllowed: 2,
    });
    const masked = maskContactDetails('راسلني على test@brand.com أو +966500000000', false, 'ar');
    const licenseGate = canBookInCountry(true, false);

    setTestResults([
      {
        nameAr: 'حساب العمولة والرسم بأعداد صحيحة ($1000 → $1050 / $850 / $200)',
        nameEn: 'Integer minor-unit math ($1000 → $1050 / $850 / $200)',
        passed:
          fin.totalChargedMinor === 105000 &&
          fin.influencerNetMinor === 85000 &&
          fin.platformTotalMinor === 20000,
        detail: `Total=${fin.totalChargedMinor}¢, Net=${fin.influencerNetMinor}¢, Platform=${fin.platformTotalMinor}¢`,
      },
      {
        nameAr: 'سياسة الإلغاء (3-7 أيام دون مسودة → 75% استرداد + عمولة على المحتفظ به)',
        nameEn: 'Cancellation tier (3-7d no draft → 75% refund + fee on retained)',
        passed: cancel7d.refundPercent === 75 && cancel7d.retainedServiceMinor === 25000,
        detail: `Refund=${cancel7d.refundToCompanyMinor}¢, Retained=${cancel7d.retainedServiceMinor}¢`,
      },
      {
        nameAr: 'منع الإلغاء بعد النشر وتحويله للنزاع',
        nameEn: 'Block cancellation after publish (dispute only)',
        passed: postPublishCancel.allowed === false,
        detail: `Allowed=${postPublishCancel.allowed}`,
      },
      {
        nameAr: 'آلة الحالات: السماح بالانتقال المباشر من confirmed إلى published عند عدم طلب مسودة',
        nameEn: 'State machine: confirmed → published when requiresDraft=false',
        passed: noDraftTransition.allowed === true && illegalSkip.allowed === false,
        detail: `NoDraft=${noDraftTransition.allowed}, RequiresDraftSkip=${illegalSkip.allowed}`,
      },
      {
        nameAr: 'إخفاء وسائل الاتصال في المحادثة قبل الدفع',
        nameEn: 'Pre-payment contact detail masking in chat',
        passed: masked.masked === true && !masked.sanitized.includes('test@brand.com'),
        detail: masked.sanitized,
      },
      {
        nameAr: 'حظر الحجز لدولة تشترط رخصة إعلان بدون رخصة سارية',
        nameEn: 'Block booking in ad-license-required country without valid license',
        passed: licenseGate === false,
        detail: `CanBook=${licenseGate}`,
      },
    ]);
  };

  return (
    <ScreenTransition screenKey="blueprint-view" className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div className="surface-2030 rounded-[30px] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-5">
          <div className="flex items-center gap-3.5">
            <Icon3DAdminCube size={46} floating />
            <div>
              <h1 className="gradient-text-modern text-2xl font-bold">
                {t(locale, 'أثير (Atheer) — ملفات Flutter و NestJS و schema.sql', 'Atheer — Flutter, NestJS & schema.sql')}
              </h1>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                {t(
                  locale,
                  'ملخص الوحدات المكتملة في المرحلة ٢ مع اختبارات تحقق مباشرة لقواعد المنصة.',
                  'Phase 2 modules implemented across Flutter, NestJS, and PostgreSQL 16 schema.sql.',
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={runVerificationSuite}
            className="btn-modern-primary flex min-h-[44px] items-center gap-2 rounded-xl px-5 text-xs font-semibold"
          >
            <Play className="h-4 w-4" />
            <span>{t(locale, 'تشغيل اختبارات القواعد الإلزامية', 'Run Domain Rule Tests')}</span>
          </button>
        </div>

        {testResults && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-6 space-y-2.5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 p-4 backdrop-blur-md"
          >
            {testResults.map((res, idx) => (
              <div
                key={idx}
                className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-2.5 last:border-b-0 last:pb-0"
              >
                <div className="flex items-center gap-2">
                  <CheckCircle2
                    className={`h-4 w-4 shrink-0 ${
                      res.passed ? 'text-emerald-400' : 'text-rose-500'
                    }`}
                  />
                  <span className="text-xs font-medium text-[var(--text-primary)]">
                    {t(locale, res.nameAr, res.nameEn)}
                  </span>
                </div>
                <span className="font-mono-num text-xs text-[var(--accent-cyan)]">
                  {res.detail}
                </span>
              </div>
            ))}
          </motion.div>
        )}

        <StaggerList className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
          <StaggerItem>
            <HoverLiftCard className="h-full p-5">
              <div className="flex items-center gap-2.5 text-sm font-bold text-[var(--text-primary)]">
                <Icon3DEscrow size={30} />
                <span>PostgreSQL 16 (database/schema.sql)</span>
              </div>
              <ul className="mt-3 space-y-1.5 text-xs text-[var(--text-secondary)]">
                <li>• countries, users, user_auth_identities, user_devices</li>
                <li>• influencer_profiles, influencer_photos (صور فقط)</li>
                <li>• services, availability_slots (CHECK booked_count &lt;= capacity)</li>
                <li>• bookings (13 states + UTC SLAs + snapshot bps)</li>
                <li>• ledger_transactions, ledger_entries (immutable trigger)</li>
                <li>• disputes (CHECK decided_by &lt;&gt; payout_executed_by)</li>
              </ul>
            </HoverLiftCard>
          </StaggerItem>

          <StaggerItem>
            <HoverLiftCard className="h-full p-5">
              <div className="flex items-center gap-2.5 text-sm font-bold text-[var(--text-primary)]">
                <Icon3DCalendar size={30} />
                <span>NestJS Modular Monolith (backend-nestjs)</span>
              </div>
              <ul className="mt-3 space-y-1.5 text-xs text-[var(--text-secondary)]">
                <li>• AuthModule · ProfilesModule (Phase 2 Implemented)</li>
                <li>• ServicesCalendarModule · SearchModule (Phase 2 Implemented)</li>
                <li>• BookingStateMachine + FeeCalculator + ContactMasker</li>
                <li>• SandboxUsdPaymentAdapter behind PaymentGatewayPort</li>
              </ul>
            </HoverLiftCard>
          </StaggerItem>

          <StaggerItem>
            <HoverLiftCard className="h-full p-5">
              <div className="flex items-center gap-2.5 text-sm font-bold text-[var(--text-primary)]">
                <Icon3DRocket size={30} />
                <span>Flutter Mobile (mobile-flutter · atheer_mobile)</span>
              </div>
              <ul className="mt-3 space-y-1.5 text-xs text-[var(--text-secondary)]">
                <li>• AtheerApp · AtheerTheme · AtheerStore</li>
                <li>• AuthScreen (Email, Apple, Google) + RolePicker</li>
                <li>• CompanyDiscoveryScreen + CreatorPublicProfileScreen</li>
                <li>• InfluencerOnboardingScreen (Photos, Accounts, KYC, Services, Calendar)</li>
              </ul>
            </HoverLiftCard>
          </StaggerItem>
        </StaggerList>
      </div>
    </ScreenTransition>
  );
};
