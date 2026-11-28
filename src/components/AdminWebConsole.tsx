import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  DollarSign,
  FileCheck,
  Lock,
  Percent,
  ShieldAlert,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  Icon3DAdminCube,
  Icon3DCalendar,
  Icon3DEarnings,
  Icon3DEscrow,
  Icon3DWallet,
} from './Icons3D';
import { HoverLiftCard, ScreenTransition, StaggerItem, StaggerList } from './MotionPrimitives';
import { formatMinorUsd } from '../domain/bookingRules';
import { getAllowedAdminScreens } from '../domain/permissions';
import { STATUS_LABELS, t } from '../i18n/strings';
import type {
  AdminScreenId,
  BookingRecord,
  CountryRule,
  DisputeRecord,
  InfluencerListing,
  LedgerEntryRow,
  Locale,
  UserRole,
} from '../types/miqad';

interface AdminWebConsoleProps {
  locale: Locale;
  role: UserRole;
  activeScreen: AdminScreenId;
  influencers: InfluencerListing[];
  bookings: BookingRecord[];
  disputes: DisputeRecord[];
  countries: CountryRule[];
  ledger: LedgerEntryRow[];
  onSelectScreen: (id: AdminScreenId) => void;
  onApproveCreator: (influencerId: string) => void;
  onApprovePhoto: (influencerId: string, photoId: string) => void;
  onDecideDispute: (disputeId: string, outcome: string) => void;
  onExecuteDisputePayout: (disputeId: string) => void;
  onUpdateCountryFee: (code: string, commissionBps: number, buyerFeeBps: number) => void;
}

export const AdminWebConsole: React.FC<AdminWebConsoleProps> = ({
  locale,
  role,
  activeScreen,
  influencers,
  bookings,
  disputes,
  countries,
  ledger,
  onSelectScreen,
  onApproveCreator,
  onApprovePhoto,
  onDecideDispute,
  onExecuteDisputePayout,
  onUpdateCountryFee,
}) => {
  const [auditNote, setAuditNote] = useState<string | null>(null);

  const isSupport = role === 'admin_support' || role === 'admin_super';
  const isFinance = role === 'admin_finance' || role === 'admin_super';
  const isSuper = role === 'admin_super';

  const allowedScreens = getAllowedAdminScreens(role);
  const isScreenAllowed = allowedScreens.includes(activeScreen);

  const allNavItems: {
    id: AdminScreenId;
    ar: string;
    en: string;
    group: 'moderation' | 'finance';
    icon: React.ReactNode;
  }[] = [
    { id: 'verification', ar: 'التحقق والصور', en: 'Verification', group: 'moderation', icon: <FileCheck className="h-4 w-4" /> },
    { id: 'bookings', ar: 'الحجوزات والمهل', en: 'Bookings & SLAs', group: 'moderation', icon: <BookOpen className="h-4 w-4" /> },
    { id: 'disputes', ar: 'النزاعات', en: 'Disputes', group: 'moderation', icon: <AlertTriangle className="h-4 w-4" /> },
    { id: 'reports', ar: 'البلاغات والحظر', en: 'Reports', group: 'moderation', icon: <ShieldAlert className="h-4 w-4" /> },
    { id: 'finance', ar: 'المالية والصرف', en: 'Finance & Payouts', group: 'finance', icon: <DollarSign className="h-4 w-4" /> },
    { id: 'commissions', ar: 'العمولات والدول', en: 'Commissions & Countries', group: 'finance', icon: <Percent className="h-4 w-4" /> },
    { id: 'ledger', ar: 'دفتر القيد والتقارير', en: 'Double-Entry Ledger', group: 'finance', icon: <BookOpen className="h-4 w-4" /> },
  ];
  const navItems = allNavItems.filter((item) => allowedScreens.includes(item.id));

  const adminGroups: { key: 'moderation' | 'finance'; ar: string; en: string }[] = [
    { key: 'moderation', ar: 'الرقابة والنزاعات', en: 'Moderation & SLAs' },
    { key: 'finance', ar: 'المالية والقواعد', en: 'Finance & Governance' },
  ];

  const pendingCreators = influencers.filter((i) => i.profileStatus === 'pending');
  const pendingPhotos = influencers.flatMap((i) =>
    i.galleryPhotos
      .filter((p) => p.status === 'pending')
      .map((p) => ({ influencer: i, photo: p })),
  );

  return (
    <div className="mx-auto max-w-7xl px-3 py-5 sm:px-6 sm:py-8">
      {/* Mobile / Tablet Spatial Horizontal Tab Strip */}
      <div className="no-scrollbar mb-4 flex items-center gap-2 overflow-x-auto pb-1 lg:hidden">
        {navItems.map((item) => {
          const isActive = activeScreen === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setAuditNote(null);
                onSelectScreen(item.id);
              }}
              className={`flex min-h-[44px] items-center gap-2 whitespace-nowrap shrink-0 rounded-2xl px-4 text-xs font-semibold transition-all ${
                isActive
                  ? 'btn-modern-primary'
                  : 'btn-modern-glass text-[var(--text-secondary)]'
              }`}
            >
              {item.icon}
              <span>{t(locale, item.ar, item.en)}</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
        <aside className="hidden lg:block lg:col-span-3">
          <div className="surface-2030 lg:sticky lg:top-24 rounded-[28px] p-4">
            <div className="mb-4 flex items-center gap-2.5 border-b border-[var(--border-hairline)] pb-3">
              <Icon3DAdminCube size={34} />
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                {t(locale, 'لوحة إدارة أثير (ويب)', 'Atheer Admin Console')}
              </h2>
            </div>
            <div className="space-y-4">
              {adminGroups.map((grp) => {
                const items = navItems.filter((item) => item.group === grp.key);
                if (items.length === 0) return null;
                return (
                  <div key={grp.key} className="space-y-1.5">
                    <p className="px-2 text-[11px] font-bold tracking-wide text-[var(--text-secondary)]">
                      {t(locale, grp.ar, grp.en)}
                    </p>
                    {items.map((item) => {
                      const isActive = activeScreen === item.id;
                      return (
                        <motion.button
                          key={item.id}
                          whileHover={{ x: locale === 'ar' ? -4 : 4, y: -2, scale: 1.01 }}
                          whileTap={{ scale: 0.96 }}
                          transition={{ type: 'spring', stiffness: 420, damping: 18 }}
                          type="button"
                          onClick={() => {
                            setAuditNote(null);
                            onSelectScreen(item.id);
                          }}
                          className={`relative flex min-h-[44px] w-full items-center gap-2.5 rounded-2xl px-3.5 text-sm transition-colors ${
                            isActive
                              ? 'text-[#0f172a] font-bold'
                              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {isActive && (
                            <motion.span
                              layoutId="adminSidebarActive"
                              transition={{ type: 'spring', stiffness: 440, damping: 24 }}
                              className="silver-active-surface absolute inset-0 rounded-2xl"
                            />
                          )}
                          <span className="relative z-10 flex items-center gap-2.5">
                            {item.icon}
                            <span className="whitespace-nowrap truncate">
                              {t(locale, item.ar, item.en)}
                            </span>
                          </span>
                        </motion.button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </aside>

        <main className="lg:col-span-9 space-y-6">
          <ScreenTransition screenKey={activeScreen}>
            {auditNote && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-4 rounded-xl border border-[var(--accent-cyan)]/40 bg-[var(--accent-cyan)]/10 px-4 py-3 text-xs text-[var(--text-primary)]"
              >
                {auditNote}
              </motion.div>
            )}

            {!isScreenAllowed ? (
              <div className="surface-2030 flex flex-col items-center justify-center gap-4 rounded-[30px] p-8 text-center">
                <div className="clay-inset flex h-14 w-14 items-center justify-center rounded-2xl text-rose-500">
                  <Lock className="h-6 w-6" />
                </div>
                <h2 className="text-lg font-bold text-[var(--text-primary)]">
                  {t(
                    locale,
                    'صلاحية مقيدة بموجب فصل المهام الإدارية',
                    'Access restricted by admin duty segregation',
                  )}
                </h2>
                {navItems[0] && (
                  <button
                    type="button"
                    onClick={() => onSelectScreen(navItems[0].id)}
                    className="btn-modern-primary min-h-[42px] rounded-xl px-5 text-xs font-semibold"
                  >
                    {t(locale, `العودة إلى ${navItems[0].ar}`, `Go to ${navItems[0].en}`)}
                  </button>
                )}
              </div>
            ) : (
              <>
            {activeScreen === 'verification' && (
              <div className="surface-2030 space-y-6 rounded-[30px] p-6">
                <div className="flex items-center gap-3">
                  <Icon3DEscrow size={40} />
                  <div>
                    <h2 className="text-xl font-bold text-[var(--text-primary)]">
                      {t(locale, 'طابور اعتماد الهوية والصور والرخص', 'KYC, Photo & Ad License Queue')}
                    </h2>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      {t(
                        locale,
                        'اعتماد الملف أو الصورة يظهرها فوراً في بحث الشركات.',
                        'Approving a profile or photo immediately publishes it to Company search.',
                      )}
                    </p>
                  </div>
                </div>

                <StaggerList className="space-y-3">
                  {pendingCreators.map((inf) => (
                    <StaggerItem key={inf.id}>
                      <HoverLiftCard className="flex flex-wrap items-center justify-between gap-3 p-4">
                        <div>
                          <p className="text-sm font-semibold text-[var(--text-primary)]">
                            {t(locale, inf.nameAr, inf.nameEn)} ({inf.countryCode})
                          </p>
                          <p className="text-xs text-[var(--text-secondary)]">
                            {t(locale, 'ملف جديد بانتظار الاعتماد الأولي + الرخصة', 'New creator profile + license awaiting approval')}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={!isSupport}
                          onClick={() => {
                            onApproveCreator(inf.id);
                            setAuditNote(
                              t(
                                locale,
                                `تم اعتماد ملف ${inf.nameAr} ونشره في البحث العام.`,
                                `Approved ${inf.nameEn} for public discovery.`,
                              ),
                            );
                          }}
                          className="btn-modern-primary min-h-[38px] rounded-xl px-4 text-xs font-semibold disabled:opacity-45"
                        >
                          {t(locale, 'اعتماد الملف والرخصة', 'Approve Profile & License')}
                        </button>
                      </HoverLiftCard>
                    </StaggerItem>
                  ))}

                  {pendingPhotos.map(({ influencer, photo }) => (
                    <StaggerItem key={photo.id}>
                      <HoverLiftCard className="flex flex-wrap items-center justify-between gap-3 p-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={photo.url}
                            alt={t(locale, influencer.nameAr, influencer.nameEn)}
                            referrerPolicy="no-referrer"
                            className="h-12 w-12 rounded-xl object-cover"
                          />
                          <div>
                            <p className="text-sm font-semibold text-[var(--text-primary)]">
                              {t(locale, influencer.nameAr, influencer.nameEn)}
                            </p>
                            <p className="text-xs text-[var(--text-secondary)]">
                              {t(locale, 'صورة مرفوعة بانتظار المراجعة', 'Uploaded photo awaiting moderation')}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!isSupport}
                          onClick={() => {
                            onApprovePhoto(influencer.id, photo.id);
                            setAuditNote(
                              t(
                                locale,
                                'تم اعتماد الصورة وإظهارها في ملف المؤثر.',
                                'Photo approved and published to creator gallery.',
                              ),
                            );
                          }}
                          className="btn-modern-primary min-h-[38px] rounded-xl px-4 text-xs font-semibold disabled:opacity-45"
                        >
                          {t(locale, 'اعتماد الصورة', 'Approve Photo')}
                        </button>
                      </HoverLiftCard>
                    </StaggerItem>
                  ))}

                  {pendingCreators.length === 0 && pendingPhotos.length === 0 && (
                    <div className="flex items-center gap-2 py-6 text-sm text-emerald-400">
                      <Check className="h-4 w-4" />
                      <span>{t(locale, 'لا توجد طلبات توثيق أو صور معلقة حالياً.', 'Verification queue is clear.')}</span>
                    </div>
                  )}
                </StaggerList>
              </div>
            )}

            {activeScreen === 'bookings' && (
              <div className="surface-2030 rounded-[30px] p-6">
                <div className="mb-4 flex items-center gap-3">
                  <Icon3DCalendar size={38} />
                  <h2 className="text-xl font-bold text-[var(--text-primary)]">
                    {t(
                      locale,
                      'متابعة الحجوزات وتدخل الدعم (دون اعتماد تلقائي للمسودات)',
                      'Bookings & SLA Escalations (No Auto-Approval)',
                    )}
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[560px] text-start text-sm">
                    <thead>
                      <tr className="border-b border-[var(--border-hairline)] text-xs text-[var(--text-secondary)]">
                        <th className="py-2.5 text-start">{t(locale, 'الرقم', 'Booking #')}</th>
                        <th className="py-2.5 text-start">{t(locale, 'الطرفان', 'Parties')}</th>
                        <th className="py-2.5 text-start">{t(locale, 'الحالة', 'Status')}</th>
                        <th className="py-2.5 text-start">{t(locale, 'المهلة', 'SLA')}</th>
                        <th className="py-2.5 text-end">{t(locale, 'القيمة', 'Amount')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-hairline)]">
                      {bookings.map((b) => (
                        <tr key={b.id} className="h-[46px] transition-colors hover:bg-[var(--accent-primary)]/8">
                          <td className="py-2.5 font-mono-num font-medium text-[var(--accent-primary)]">{b.bookingNumber}</td>
                          <td className="py-2.5">
                            {b.companyName} → {t(locale, b.influencerNameAr, b.influencerNameEn)}
                          </td>
                          <td className="py-2.5">
                            {t(locale, STATUS_LABELS[b.status].ar, STATUS_LABELS[b.status].en)}
                          </td>
                          <td className="py-2.5 text-xs text-[var(--text-secondary)]">
                            {t(locale, b.deadlineLabelAr, b.deadlineLabelEn)}
                          </td>
                          <td className="py-2.5 text-end font-mono-num font-semibold">
                            {formatMinorUsd(b.servicePriceMinor)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeScreen === 'disputes' && (
              <div className="surface-2030 space-y-4 rounded-[30px] p-6">
                <div className="flex items-center gap-3">
                  <Icon3DEscrow size={38} />
                  <div>
                    <h2 className="text-xl font-bold text-[var(--text-primary)]">
                      {t(locale, 'إدارة النزاعات (فصل القرار عن التحويل)', 'Disputes Workbench (Duty Segregation)')}
                    </h2>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      {t(
                        locale,
                        'الأدلة خلال ٤٨ ساعة · القرار خلال ٥ أيام عمل · من يقرر النزاع لا ينفذ التحويل المالي.',
                        '48h evidence window · 5 business days decision · Support decides, Finance executes transfer separately.',
                      )}
                    </p>
                  </div>
                </div>

                {disputes.map((d) => (
                  <HoverLiftCard key={d.id} className="space-y-3 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-bold text-[var(--text-primary)]">
                        <span className="font-mono-num">{d.bookingNumber}</span> · {d.companyName} vs{' '}
                        {t(locale, d.influencerNameAr, d.influencerNameEn)}
                      </p>
                      <span className="font-mono-num text-sm font-bold text-rose-400">
                        {t(locale, 'مجمد:', 'Frozen:')} {formatMinorUsd(d.amountFrozenMinor)}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {t(locale, d.reasonAr, d.reasonEn)}
                    </p>
                    <p className="font-mono-num text-xs text-[var(--text-secondary)]">
                      {t(locale, 'مهلة الأدلة:', 'Evidence UTC:')} {d.evidenceDeadlineUtc} ·{' '}
                      {t(locale, 'مهلة القرار:', 'Decision UTC:')} {d.resolutionDeadlineUtc}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-3">
                      <div className="text-xs">
                        <span className="text-[var(--text-secondary)]">
                          {t(locale, 'قرار الدعم:', 'Support Decision:')}{' '}
                        </span>
                        <span className="font-medium text-[var(--text-primary)]">
                          {d.decisionOutcome ?? t(locale, 'قيد المراجعة', 'Pending review')}
                        </span>
                        {d.decidedBySupport && (
                          <span className="text-[var(--text-secondary)]"> ({d.decidedBySupport})</span>
                        )}
                      </div>
                      {!d.decisionOutcome && (
                        <button
                          type="button"
                          disabled={!isSupport}
                          onClick={() =>
                            onDecideDispute(
                              d.id,
                              t(locale, 'استرداد جزئي 25% للشركة وصرف المتبقي', '25% partial refund + remainder payout'),
                            )
                          }
                          className="btn-modern-primary min-h-[38px] rounded-xl px-3.5 text-xs font-semibold disabled:opacity-45"
                        >
                          {t(locale, 'إصدار قرار النزاع (دعم فقط)', 'Issue Decision (Support)')}
                        </button>
                      )}
                    </div>
                  </HoverLiftCard>
                ))}
              </div>
            )}

            {activeScreen === 'finance' && (
              <div className="surface-2030 space-y-4 rounded-[30px] p-6">
                <div className="flex items-center gap-3">
                  <Icon3DWallet size={38} />
                  <h2 className="text-xl font-bold text-[var(--text-primary)]">
                    {t(locale, 'تنفيذ الصرف والاسترداد (المالية فقط)', 'Payout & Refund Execution (Finance Only)')}
                  </h2>
                </div>

                {!isFinance && (
                  <p className="flex items-center gap-1.5 text-xs text-rose-400">
                    <Lock className="h-4 w-4" />
                    <span>
                      {t(
                        locale,
                        'صلاحية تنفيذ التحويلات المالية مقيدة بفريق المالية فقط.',
                        'Financial transfers are restricted to Admin Finance.',
                      )}
                    </span>
                  </p>
                )}

                <div className="divide-y divide-[var(--border-hairline)]">
                  {disputes.map((d) => (
                    <div key={d.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                      <div>
                        <p className="text-sm font-semibold text-[var(--text-primary)]">
                          {d.bookingNumber} · {d.decisionOutcome}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {t(locale, 'صاحب القرار:', 'Decided by:')} {d.decidedBySupport}
                        </p>
                      </div>
                      {d.payoutExecutedByFinance ? (
                        <span className="text-xs font-medium text-emerald-400">
                          {t(locale, `تم التنفيذ (${d.payoutExecutedByFinance})`, `Executed (${d.payoutExecutedByFinance})`)}
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!isFinance || !d.decisionOutcome}
                          onClick={() => {
                            onExecuteDisputePayout(d.id);
                            setAuditNote(
                              t(
                                locale,
                                'تم تنفيذ التسوية المالية بمفتاح عدم تكرار وتسجيلها في دفتر القيد.',
                                'Settlement transfer executed with idempotency key and logged to ledger.',
                              ),
                            );
                          }}
                          className="btn-modern-primary min-h-[40px] rounded-xl px-4 text-xs font-semibold disabled:opacity-45"
                        >
                          {t(locale, 'تنفيذ التحويل المالي (مالية)', 'Execute Transfer (Finance)')}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeScreen === 'commissions' && (
              <div className="surface-2030 space-y-4 rounded-[30px] p-6">
                <div className="flex items-center gap-3">
                  <Icon3DEarnings size={38} />
                  <h2 className="text-xl font-bold text-[var(--text-primary)]">
                    {t(locale, 'إعدادات الدول والعمولات والترخيص', 'Country Rollout, Commissions & Licenses')}
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[580px] text-start text-sm">
                    <thead>
                      <tr className="border-b border-[var(--border-hairline)] text-xs text-[var(--text-secondary)]">
                        <th className="py-2.5 text-start">{t(locale, 'الدولة', 'Country')}</th>
                        <th className="py-2.5 text-start">{t(locale, 'العملة والمزود', 'Currency / Provider')}</th>
                        <th className="py-2.5 text-start">{t(locale, 'رخصة إعلان', 'Ad License')}</th>
                        <th className="py-2.5 text-end">{t(locale, 'عمولة المؤثر', 'Creator Fee')}</th>
                        <th className="py-2.5 text-end">{t(locale, 'رسم الشركة', 'Buyer Fee')}</th>
                        <th className="py-2.5 text-end">{t(locale, 'تعديل', 'Action')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-hairline)]">
                      {countries.map((c) => (
                        <tr key={c.code} className="h-[46px] transition-colors hover:bg-[var(--accent-primary)]/8">
                          <td className="py-2.5 font-medium">
                            {c.code} · {t(locale, c.nameAr, c.nameEn)}
                          </td>
                          <td className="py-2.5 font-mono-num text-xs">
                            {c.currency} · {c.providerKey}
                          </td>
                          <td className="py-2.5 text-xs">
                            {c.adLicenseRequired
                              ? t(locale, 'مطلوبة إلزامياً', 'Required')
                              : t(locale, 'غير مطلوبة', 'Not required')}
                          </td>
                          <td className="py-2.5 text-end font-mono-num">
                            {(c.commissionBps / 100).toFixed(1)}%
                          </td>
                          <td className="py-2.5 text-end font-mono-num">
                            {(c.buyerFeeBps / 100).toFixed(1)}%
                          </td>
                          <td className="py-2.5 text-end">
                            <button
                              type="button"
                              disabled={!isSuper}
                              onClick={() => {
                                onUpdateCountryFee(
                                  c.code,
                                  c.commissionBps === 1500 ? 1200 : 1500,
                                  c.buyerFeeBps,
                                );
                                setAuditNote(
                                  t(
                                    locale,
                                    `تم تحديث نسبة عمولة ${c.code} للحجوزات الجديدة مع الإبقاء على النسب المثبتة للحجوزات السابقة.`,
                                    `Updated ${c.code} rate for future bookings while preserving existing snapshots.`,
                                  ),
                                );
                              }}
                              className="btn-modern-glass min-h-[34px] rounded-lg px-3 text-xs disabled:opacity-45"
                            >
                              {c.commissionBps === 1500 ? '15% → 12%' : '12% → 15%'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeScreen === 'reports' && (
              <div className="surface-2030 rounded-[30px] p-6">
                <h2 className="mb-4 text-xl font-bold text-[var(--text-primary)]">
                  {t(locale, 'البلاغات وتصفية المحتوى', 'Reports & Content Moderation')}
                </h2>
                <div className="divide-y divide-[var(--border-hairline)]">
                  <div className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                    <div>
                      <p className="text-sm font-semibold text-[var(--text-primary)]">
                        {t(locale, 'بلاغ آلي: محاولة مشاركة بريد إلكتروني قبل الدفع', 'Auto-Flag: Email shared prior to payment')}
                      </p>
                      <p className="text-xs text-[var(--text-secondary)]">
                        AT-2026-1039 · {t(locale, 'تم الحجب تلقائياً قبل الوصول للطرف الآخر', 'Masked automatically before delivery')}
                      </p>
                    </div>
                    <span className="text-xs font-medium text-emerald-400">
                      {t(locale, 'تم الاحتواء آلياً', 'Auto-mitigated')}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {activeScreen === 'ledger' && (
              <div className="surface-2030 rounded-[30px] p-6">
                <div className="mb-4 flex items-center gap-3">
                  <Icon3DWallet size={38} />
                  <div>
                    <h2 className="text-xl font-bold text-[var(--text-primary)]">
                      {t(locale, 'دفتر القيد المزدوج غير القابل للتعديل', 'Immutable Double-Entry Ledger')}
                    </h2>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {t(
                        locale,
                        'جميع المبالغ مخزنة بأصغر وحدة عملة (سنت) ولا تقبل التعديل أو الحذف.',
                        'All amounts stored in integer minor units (cents); append-only immutable entries.',
                      )}
                    </p>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[580px] text-start text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-[var(--border-hairline)] text-xs text-[var(--text-secondary)]">
                        <th className="py-2.5 text-start">{t(locale, 'الحجز', 'Booking')}</th>
                        <th className="py-2.5 text-start">{t(locale, 'الحساب', 'Account')}</th>
                        <th className="py-2.5 text-start">{t(locale, 'القيد', 'Entry')}</th>
                        <th className="py-2.5 text-end">{t(locale, 'المبلغ', 'Amount')}</th>
                        <th className="py-2.5 text-start ps-4">{t(locale, 'البيان', 'Description')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-hairline)]">
                      {ledger.map((row) => (
                        <tr key={row.id} className="h-[44px] transition-colors hover:bg-[var(--accent-primary)]/8">
                          <td className="py-2 font-mono-num text-[var(--accent-primary)]">{row.bookingNumber}</td>
                          <td className="py-2 font-mono-num text-xs">{row.accountCode}</td>
                          <td className="py-2">
                            {row.direction === 'debit'
                              ? t(locale, 'مدين (Debit)', 'Debit')
                              : t(locale, 'دائن (Credit)', 'Credit')}
                          </td>
                          <td className="py-2 text-end font-mono-num font-semibold">
                            {formatMinorUsd(row.amountMinor)}
                          </td>
                          <td className="py-2 ps-4 text-xs text-[var(--text-secondary)]">
                            {t(locale, row.descriptionAr, row.descriptionEn)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
              </>
            )}
          </ScreenTransition>
        </main>
      </div>
    </div>
  );
};
