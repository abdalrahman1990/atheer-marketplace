import React, { useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  DollarSign,
  Image as ImageIcon,
  Lock,
  Plus,
  Upload,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  Icon3DCalendar,
  Icon3DCreator,
  Icon3DEarnings,
  Icon3DEscrow,
  Icon3DPhoto,
  Icon3DRocket,
  Icon3DWallet,
} from './Icons3D';
import {
  HoverLiftCard,
  ScreenTransition,
  SpatialCard,
  StaggerItem,
  StaggerList,
} from './MotionPrimitives';
import { calculateBookingFinancials, formatMinorUsd } from '../domain/bookingRules';
import { getAllowedInfluencerScreens } from '../domain/permissions';
import { STATUS_LABELS, t } from '../i18n/strings';
import type {
  BookingRecord,
  InfluencerListing,
  InfluencerScreenId,
  Locale,
  SocialPlatform,
  UserRole,
} from '../types/miqad';

interface InfluencerScreensProps {
  locale: Locale;
  role: UserRole;
  activeScreen: InfluencerScreenId;
  influencer: InfluencerListing;
  bookings: BookingRecord[];
  mobileViewport: boolean;
  onSelectScreen: (id: InfluencerScreenId) => void;
  onRespondToBooking: (bookingId: string, decision: 'accept' | 'counter' | 'decline') => void;
  onSubmitDeliverable: (bookingId: string, type: 'draft' | 'proof', payload: string) => void;
  onAddSlot: (dateUtc: string, windowUtc: string, capacity: number) => void;
  onAddService: (titleAr: string, titleEn: string, priceUsd: number, requiresDraft: boolean) => void;
  onSubmitPhoto: () => void;
  onLinkSocialAccount: (platform: SocialPlatform, handle: string, followers: number) => void;
  onSubmitLicense: (countryCode: string, licenseNumber: string) => void;
}

export const InfluencerScreens: React.FC<InfluencerScreensProps> = ({
  locale,
  role,
  activeScreen,
  influencer,
  bookings,
  mobileViewport,
  onSelectScreen,
  onRespondToBooking,
  onSubmitDeliverable,
  onAddSlot,
  onAddService,
  onSubmitPhoto,
  onLinkSocialAccount,
  onSubmitLicense,
}) => {
  const isTalentManager = role === 'talent_manager';

  const [newSlotDate, setNewSlotDate] = useState('2026-12-18');
  const [newSlotWindow, setNewSlotWindow] = useState('16:00–18:00 UTC');
  const [newSlotCap, setNewSlotCap] = useState(2);

  const [newSrvTitleAr, setNewSrvTitleAr] = useState('');
  const [newSrvTitleEn, setNewSrvTitleEn] = useState('');
  const [newSrvPriceUsd, setNewSrvPriceUsd] = useState(1200);
  const [newSrvDraft, setNewSrvDraft] = useState(true);

  const [linkPlatform, setLinkPlatform] = useState<SocialPlatform>('snapchat');
  const [linkHandle, setLinkHandle] = useState('');
  const [linkFollowers, setLinkFollowers] = useState(150000);

  const [licenseCountry, setLicenseCountry] = useState('AE');
  const [licenseCode, setLicenseCode] = useState('NMC-AE-90112');

  const [proofUrl, setProofUrl] = useState('https://social.example/layan/post-901');
  const [paidDisclosure, setPaidDisclosure] = useState(true);
  const [draftNote, setDraftNote] = useState('تم تجهيز مسودة الإعلان مع الإضاءة المطلوبة.');
  const [feedback, setFeedback] = useState<string | null>(null);

  const allowedScreens = getAllowedInfluencerScreens(role);
  const isScreenAllowed = allowedScreens.includes(activeScreen);

  const allScreens: {
    id: InfluencerScreenId;
    ar: string;
    en: string;
    group: 'profile' | 'workflow' | 'finance';
  }[] = [
    { id: 'earnings', ar: 'لوحة الأرباح', en: 'Earnings', group: 'finance' },
    { id: 'payout_account', ar: 'حساب الصرف', en: 'Payout Account', group: 'finance' },
    { id: 'profile_photos', ar: 'ملفي وصوري', en: 'Profile & Photos', group: 'profile' },
    { id: 'accounts', ar: 'ربط الحسابات', en: 'Connected Accounts', group: 'profile' },
    { id: 'verification', ar: 'التوثيق والرخصة', en: 'KYC & License', group: 'profile' },
    { id: 'services', ar: 'الخدمات', en: 'Services', group: 'workflow' },
    { id: 'calendar', ar: 'التقويم والسعة', en: 'Capacity Calendar', group: 'workflow' },
    { id: 'requests', ar: 'الطلبات (٤٨ ساعة)', en: 'Requests (48h)', group: 'workflow' },
    { id: 'deliverables', ar: 'رفع المسودة والإثبات', en: 'Draft & Proof', group: 'workflow' },
  ];
  const screens = allScreens.filter((s) => allowedScreens.includes(s.id));

  const sidebarGroups: { key: 'finance' | 'profile' | 'workflow'; ar: string; en: string }[] = [
    { key: 'finance', ar: 'الأرباح والصرف', en: 'Earnings & Payout' },
    { key: 'profile', ar: 'الملف والتوثيق', en: 'Profile & KYC' },
    { key: 'workflow', ar: 'الخدمات والطلبات', en: 'Services & Workflow' },
  ];

  const completedNetMinor = bookings
    .filter((b) => b.status === 'completed' || b.status === 'published')
    .reduce(
      (sum, b) =>
        sum +
        calculateBookingFinancials(b.servicePriceMinor, b.commissionBps, b.buyerFeeBps)
          .influencerNetMinor,
      0,
    );

  const escrowNetMinor = bookings
    .filter((b) =>
      ['confirmed', 'draft_submitted', 'revision_requested', 'approved'].includes(b.status),
    )
    .reduce(
      (sum, b) =>
        sum +
        calculateBookingFinancials(b.servicePriceMinor, b.commissionBps, b.buyerFeeBps)
          .influencerNetMinor,
      0,
    );

  return (
    <div className="mx-auto max-w-7xl px-3 py-5 sm:px-6 sm:py-8">
      {/* Mobile / Tablet Spatial Horizontal Tab Strip */}
      <div className="no-scrollbar mb-4 flex items-center gap-2 overflow-x-auto pb-1 lg:hidden">
        {screens.map((s) => {
          const isActive = activeScreen === s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setFeedback(null);
                onSelectScreen(s.id);
              }}
              className={`min-h-[44px] whitespace-nowrap shrink-0 rounded-2xl px-4 text-xs font-semibold transition-all ${
                isActive
                  ? 'btn-modern-primary'
                  : 'btn-modern-glass text-[var(--text-secondary)]'
              }`}
            >
              {t(locale, s.ar, s.en)}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
        <aside className="hidden lg:block lg:col-span-3">
          <div className="surface-2030 lg:sticky lg:top-24 rounded-[28px] p-4">
            <div className="mb-4 flex items-center gap-2.5 border-b border-[var(--border-hairline)] pb-3">
              <Icon3DEarnings size={34} />
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                {t(
                  locale,
                  `شاشات المؤثر (${screens.length})`,
                  `Creator Screens (${screens.length})`,
                )}
              </h2>
            </div>
            <div className="space-y-4">
              {sidebarGroups.map((grp) => {
                const items = screens.filter((s) => s.group === grp.key);
                if (items.length === 0) return null;
                return (
                  <div key={grp.key} className="space-y-1.5">
                    <p className="px-2 text-[11px] font-bold tracking-wide text-[var(--text-secondary)]">
                      {t(locale, grp.ar, grp.en)}
                    </p>
                    {items.map((s) => {
                      const isActive = activeScreen === s.id;
                      return (
                        <motion.button
                          key={s.id}
                          whileHover={{ x: locale === 'ar' ? -4 : 4, y: -2, scale: 1.01 }}
                          whileTap={{ scale: 0.96 }}
                          transition={{ type: 'spring', stiffness: 420, damping: 18 }}
                          type="button"
                          onClick={() => {
                            setFeedback(null);
                            onSelectScreen(s.id);
                          }}
                          className={`relative flex min-h-[44px] w-full items-center justify-between rounded-2xl px-3.5 text-sm transition-colors ${
                            isActive
                              ? 'text-[#0f172a] font-bold'
                              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {isActive && (
                            <motion.span
                              layoutId="influencerSidebarActive"
                              transition={{ type: 'spring', stiffness: 440, damping: 24 }}
                              className="silver-active-surface absolute inset-0 rounded-2xl"
                            />
                          )}
                          <span className="relative z-10 whitespace-nowrap truncate">
                            {t(locale, s.ar, s.en)}
                          </span>
                          {s.id === 'payout_account' && isTalentManager && (
                            <Lock className="relative z-10 h-3.5 w-3.5 opacity-80" />
                          )}
                        </motion.button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </aside>

        <main className="lg:col-span-9">
          <div
            className={
              mobileViewport
                ? 'surface-2030 phone-bezel-2030 mx-auto flex h-[760px] max-w-[412px] flex-col overflow-hidden rounded-[40px]'
                : 'space-y-6'
            }
          >
            {mobileViewport && (
              <div className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/90 px-5 backdrop-blur-xl">
                <span className="gradient-text-modern text-sm font-extrabold">
                  {t(locale, 'أثير · المؤثر', 'Atheer · Creator')}
                </span>
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  {t(
                    locale,
                    screens.find((s) => s.id === activeScreen)?.ar ?? '',
                    screens.find((s) => s.id === activeScreen)?.en ?? '',
                  )}
                </span>
              </div>
            )}

            <div className={mobileViewport ? 'flex-1 overflow-y-auto p-4 space-y-5' : 'space-y-6'}>
              <ScreenTransition screenKey={activeScreen}>
                {isTalentManager && (
                  <div className="mb-4 rounded-xl border border-[var(--accent-bronze)]/40 bg-[var(--accent-bronze)]/10 px-4 py-3 text-xs text-[var(--text-primary)]">
                    {t(
                      locale,
                      'أنت تستعرض الآن بصلاحية مدير أعمال المؤثر: يمكنك إدارة الطلبات والتقويم والمحادثات، ويُمنع تغيير حساب الصرف.',
                      'Viewing as Talent Manager: Requests, calendar & chat enabled; Payout account modification is locked.',
                    )}
                  </div>
                )}

                {feedback && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mb-4 rounded-xl border border-emerald-400/40 bg-emerald-500/12 px-4 py-3 text-sm text-[var(--text-primary)]"
                  >
                    {feedback}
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
                        'مقيد: هذه الشاشة غير متاحة لصلاحية حسابك',
                        'Restricted: Screen unavailable for your account role',
                      )}
                    </h2>
                    <p className="max-w-md text-xs text-[var(--text-secondary)]">
                      {t(
                        locale,
                        'يقتصر الوصول إلى الأرباح وحساب الصرف البنكي على حساب المؤثر الأساسي لحماية العوائد المالية.',
                        'Earnings and bank payout accounts are restricted to the verified Influencer account.',
                      )}
                    </p>
                    {screens[0] && (
                      <button
                        type="button"
                        onClick={() => onSelectScreen(screens[0].id)}
                        className="btn-modern-primary min-h-[42px] rounded-xl px-5 text-xs font-semibold"
                      >
                        {t(locale, `الانتقال إلى ${screens[0].ar}`, `Go to ${screens[0].en}`)}
                      </button>
                    )}
                  </div>
                ) : (
                  <>
                {activeScreen === 'earnings' && (
                  <div className="surface-2030 space-y-6 rounded-[30px] p-6">
                    <div className="flex items-center gap-3">
                      <Icon3DEarnings size={42} floating />
                      <h2 className="text-xl font-bold text-[var(--text-primary)]">
                        {t(locale, 'لوحة الأرباح الصافية (بعد خصم ١٥٪)', 'Net Earnings (After 15% Commission)')}
                      </h2>
                    </div>

                    <StaggerList className={`grid grid-cols-1 gap-4 ${mobileViewport ? '' : 'sm:grid-cols-3'}`}>
                      <StaggerItem>
                        <HoverLiftCard className="p-4">
                          <p className="text-xs text-[var(--text-secondary)]">
                            {t(locale, 'صافي مستحق قيد الضمان', 'Net in Escrow')}
                          </p>
                          <p className="mt-2 font-mono-num text-2xl font-bold text-[var(--accent-primary)]">
                            {formatMinorUsd(escrowNetMinor)}
                          </p>
                        </HoverLiftCard>
                      </StaggerItem>
                      <StaggerItem>
                        <HoverLiftCard className="p-4">
                          <p className="text-xs text-[var(--text-secondary)]">
                            {t(locale, 'جاهز للصرف بعد التنفيذ', 'Payable Post-Publish')}
                          </p>
                          <p className="mt-2 font-mono-num text-2xl font-bold text-[var(--accent-cyan)]">
                            {formatMinorUsd(completedNetMinor)}
                          </p>
                        </HoverLiftCard>
                      </StaggerItem>
                      <StaggerItem>
                        <HoverLiftCard className="p-4">
                          <p className="text-xs text-[var(--text-secondary)]">
                            {t(locale, 'مثال حجز بقيمة $1,000', 'Example $1,000 Service')}
                          </p>
                          <p className="mt-2 font-mono-num text-2xl font-bold text-[var(--accent-bronze)]">
                            $850
                          </p>
                        </HoverLiftCard>
                      </StaggerItem>
                    </StaggerList>
                  </div>
                )}

                {activeScreen === 'profile_photos' && (
                  <div className="surface-2030 space-y-5 rounded-[30px] p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <Icon3DPhoto size={40} />
                        <h2 className="text-xl font-bold text-[var(--text-primary)]">
                          {t(locale, 'ملفي ومعرض الصور', 'My Profile & Curated Photos')}
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onSubmitPhoto();
                          setFeedback(
                            t(
                              locale,
                              'تم رفع الصورة بحالة (قيد مراجعة الدعم) ولن تظهر للعامة حتى تُعتمد.',
                              'Photo uploaded as Pending Support Review; hidden from public until approved.',
                            ),
                          );
                        }}
                        className="btn-modern-primary flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>{t(locale, 'رفع صورة جديدة', 'Upload Photo')}</span>
                      </button>
                    </div>

                    <p className="text-xs text-[var(--text-secondary)]">
                      {t(
                        locale,
                        'يعتمد فريق الدعم الصور والملف قبل الظهور العام. لا توجد منشورات أو فيديوهات.',
                        'Support approves all profile photos prior to public listing. No posts or video feeds.',
                      )}
                    </p>
                    <StaggerList className={`grid grid-cols-1 gap-4 ${mobileViewport ? '' : 'sm:grid-cols-2'}`}>
                      {influencer.galleryPhotos.map((p) => (
                        <StaggerItem key={p.id}>
                          <SpatialCard className="group overflow-hidden">
                            <div className="aspect-[4/3] overflow-hidden">
                              <img
                                src={p.url}
                                alt={t(locale, 'صورة المؤثر', 'Creator photo')}
                                referrerPolicy="no-referrer"
                                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                              />
                            </div>
                            <div className="flex items-center justify-between bg-[var(--bg-canvas)]/70 px-4 py-2.5 text-xs">
                              <span>{t(locale, 'حالة المراجعة', 'Moderation Status')}</span>
                              <span
                                className={`font-medium ${
                                  p.status === 'approved'
                                    ? 'text-emerald-400'
                                    : p.status === 'pending'
                                    ? 'text-amber-400'
                                    : 'text-rose-500'
                                }`}
                              >
                                {p.status === 'approved'
                                  ? t(locale, 'معتمدة للظهور العام', 'Approved')
                                  : p.status === 'pending'
                                  ? t(locale, 'قيد مراجعة الدعم', 'Pending Review')
                                  : t(locale, 'مرفوضة', 'Rejected')}
                              </span>
                            </div>
                          </SpatialCard>
                        </StaggerItem>
                      ))}
                    </StaggerList>
                  </div>
                )}

                {activeScreen === 'accounts' && (
                  <div className="surface-2030 space-y-5 rounded-[30px] p-6">
                    <div className="flex items-center gap-3">
                      <Icon3DCreator size={38} />
                      <h2 className="text-xl font-bold text-[var(--text-primary)]">
                        {t(locale, 'ربط حسابات التواصل الاجتماعي', 'Connected Social Accounts')}
                      </h2>
                    </div>
                    <div className="divide-y divide-[var(--border-hairline)]">
                      {influencer.socialAccounts.map((acc) => (
                        <div key={acc.id} className="flex items-center justify-between py-3.5">
                          <div>
                            <p className="text-sm font-semibold text-[var(--text-primary)]">
                              {acc.platform.toUpperCase()} ·{' '}
                              <span className="font-mono-num text-[var(--accent-primary)]">{acc.handle}</span>
                            </p>
                            <p className="text-xs text-[var(--text-secondary)]">
                              {t(locale, 'الجمهور الموثق:', 'Verified audience:')}{' '}
                              <span className="font-mono-num">
                                {(acc.followers / 1000).toFixed(0)}K
                              </span>
                            </p>
                          </div>
                          <span className="text-xs font-medium text-emerald-400">
                            {t(locale, 'مربوط ومشفر', 'Linked & Encrypted')}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className={`grid grid-cols-1 gap-3 border-t border-[var(--border-hairline)] pt-4 ${mobileViewport ? '' : 'sm:grid-cols-3'}`}>
                      <select
                        value={linkPlatform}
                        onChange={(e) => setLinkPlatform(e.target.value as SocialPlatform)}
                        className="clay-inset min-h-[44px] rounded-2xl px-3.5 text-sm"
                      >
                        <option value="snapchat">Snapchat</option>
                        <option value="instagram">Instagram</option>
                        <option value="tiktok">TikTok</option>
                        <option value="youtube">YouTube</option>
                        <option value="x">X</option>
                      </select>
                      <input
                        type="text"
                        value={linkHandle}
                        onChange={(e) => setLinkHandle(e.target.value)}
                        placeholder={t(locale, 'اسم الحساب @handle...', '@handle...')}
                        className="clay-inset min-h-[44px] rounded-2xl px-3.5 text-sm"
                      />
                      <input
                        type="number"
                        min={1000}
                        step={5000}
                        value={linkFollowers}
                        onChange={(e) => setLinkFollowers(Number(e.target.value))}
                        className="clay-inset min-h-[44px] rounded-2xl px-3.5 font-mono-num text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!linkHandle.trim()) return;
                          onLinkSocialAccount(linkPlatform, linkHandle.trim(), linkFollowers);
                          setLinkHandle('');
                          setFeedback(
                            t(
                              locale,
                              'تم ربط الحساب وتشفير رمز الوصول.',
                              'Social account linked and OAuth token encrypted.',
                            ),
                          );
                        }}
                        className={`btn-modern-primary min-h-[44px] rounded-xl px-4 text-sm font-semibold ${mobileViewport ? '' : 'sm:col-span-3'}`}
                      >
                        {t(locale, 'ربط حساب جديد', 'Link New Account')}
                      </button>
                    </div>
                  </div>
                )}

                {activeScreen === 'verification' && (
                  <div className="surface-2030 space-y-5 rounded-[30px] p-6">
                    <div className="flex items-center gap-3">
                      <Icon3DEscrow size={38} />
                      <h2 className="text-xl font-bold text-[var(--text-primary)]">
                        {t(locale, 'توثيق الهوية ورخص الإعلان حسب الدولة', 'Identity & Country Ad Licenses')}
                      </h2>
                    </div>
                    <div className="space-y-3">
                      <HoverLiftCard className="flex items-center justify-between p-4">
                        <div>
                          <p className="text-sm font-semibold text-[var(--text-primary)]">
                            {t(locale, 'توثيق الهوية الوطنية / جواز السفر', 'National ID / Passport KYC')}
                          </p>
                          <p className="text-xs text-[var(--text-secondary)]">
                            {influencer.kycVerified
                              ? t(locale, 'معتمد من فريق الدعم', 'Verified by Support')
                              : t(locale, 'قيد المراجعة', 'Pending review')}
                          </p>
                        </div>
                        <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                      </HoverLiftCard>

                      <HoverLiftCard className="flex items-center justify-between p-4">
                        <div>
                          <p className="text-sm font-semibold text-[var(--text-primary)]">
                            {t(locale, 'رخصة الإعلان — السعودية (SA)', 'Ad License — Saudi Arabia (SA)')}
                          </p>
                          <p className="font-mono-num text-xs text-[var(--text-secondary)]">
                            {influencer.licenseNumber ?? 'MAWTHOOQ-88412'} · Valid until 2027-08-01 UTC
                          </p>
                        </div>
                        <span className="text-xs font-medium text-emerald-400">
                          {t(locale, 'سارية ومعتمدة', 'Active & Verified')}
                        </span>
                      </HoverLiftCard>
                    </div>

                    <div className={`grid grid-cols-1 gap-3 border-t border-[var(--border-hairline)] pt-4 ${mobileViewport ? '' : 'sm:grid-cols-2'}`}>
                      <select
                        value={licenseCountry}
                        onChange={(e) => setLicenseCountry(e.target.value)}
                        className="clay-inset min-h-[44px] rounded-2xl px-3.5 text-sm"
                      >
                        <option value="SA">SA · السعودية</option>
                        <option value="AE">AE · الإمارات</option>
                      </select>
                      <input
                        type="text"
                        value={licenseCode}
                        onChange={(e) => setLicenseCode(e.target.value)}
                        className="clay-inset min-h-[44px] rounded-2xl px-3.5 font-mono-num text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          onSubmitLicense(licenseCountry, licenseCode);
                          setFeedback(
                            t(
                              locale,
                              'تم إرسال رخصة الإعلان إلى طابور التحقق لدى الدعم.',
                              'Ad license submitted to Support verification queue.',
                            ),
                          );
                        }}
                        className={`btn-modern-primary min-h-[44px] rounded-xl px-4 text-sm font-semibold ${mobileViewport ? '' : 'sm:col-span-2'}`}
                      >
                        {t(locale, 'تقديم رخصة إعلان للاعتماد', 'Submit Country Ad License')}
                      </button>
                    </div>
                  </div>
                )}

                {activeScreen === 'services' && (
                  <div className="surface-2030 space-y-5 rounded-[30px] p-6">
                    <div className="flex items-center gap-3">
                      <Icon3DRocket size={38} />
                      <h2 className="text-xl font-bold text-[var(--text-primary)]">
                        {t(locale, 'إدارة الخدمات الإعلانية', 'Manage Ad Services')}
                      </h2>
                    </div>
                    <div className="space-y-2.5">
                      {influencer.services.map((s) => (
                        <HoverLiftCard key={s.id} className="flex items-center justify-between p-4">
                          <div>
                            <p className="text-sm font-semibold text-[var(--text-primary)]">
                              {t(locale, s.titleAr, s.titleEn)}
                            </p>
                            <p className="text-xs text-[var(--text-secondary)]">
                              {s.platform.toUpperCase()} ·{' '}
                              {s.requiresDraft
                                ? t(locale, `مسودة + ${s.revisionsIncluded} تعديل`, `Draft + ${s.revisionsIncluded} revisions`)
                                : t(locale, 'بدون مسودة', 'No draft')}{' '}
                              · {t(locale, `بقاء ${s.retentionHours} ساعة`, `${s.retentionHours}h retention`)}
                            </p>
                          </div>
                          <span className="font-mono-num text-sm font-bold text-[var(--accent-cyan)]">
                            {formatMinorUsd(s.priceMinor)}
                          </span>
                        </HoverLiftCard>
                      ))}
                    </div>

                    <div className={`grid grid-cols-1 gap-3 border-t border-[var(--border-hairline)] pt-4 ${mobileViewport ? '' : 'sm:grid-cols-2'}`}>
                      <input
                        type="text"
                        value={newSrvTitleAr}
                        onChange={(e) => setNewSrvTitleAr(e.target.value)}
                        placeholder={t(locale, 'اسم الخدمة بالعربية...', 'Service title (Arabic)...')}
                        className="clay-inset min-h-[44px] rounded-2xl px-3.5 text-sm"
                      />
                      <input
                        type="text"
                        value={newSrvTitleEn}
                        onChange={(e) => setNewSrvTitleEn(e.target.value)}
                        placeholder={t(locale, 'اسم الخدمة بالإنجليزية...', 'Service title (English)...')}
                        className="clay-inset min-h-[44px] rounded-2xl px-3.5 text-sm"
                      />
                      <input
                        type="number"
                        min={100}
                        step={50}
                        value={newSrvPriceUsd}
                        onChange={(e) => setNewSrvPriceUsd(Number(e.target.value))}
                        className="clay-inset min-h-[44px] rounded-2xl px-3.5 font-mono-num text-sm"
                      />
                      <label className="flex min-h-[44px] items-center gap-2 text-xs text-[var(--text-primary)]">
                        <input
                          type="checkbox"
                          checked={newSrvDraft}
                          onChange={(e) => setNewSrvDraft(e.target.checked)}
                          className="h-4 w-4 accent-[var(--accent-primary)]"
                        />
                        <span>{t(locale, 'تتطلب مسودة قبل النشر', 'Requires pre-publish draft')}</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          if (!newSrvTitleAr.trim() && !newSrvTitleEn.trim()) return;
                          onAddService(
                            newSrvTitleAr.trim() || newSrvTitleEn.trim(),
                            newSrvTitleEn.trim() || newSrvTitleAr.trim(),
                            newSrvPriceUsd,
                            newSrvDraft,
                          );
                          setNewSrvTitleAr('');
                          setNewSrvTitleEn('');
                          setFeedback(t(locale, 'تمت إضافة الخدمة الجديدة بنجاح.', 'New service added.'));
                        }}
                        className={`btn-modern-primary min-h-[44px] rounded-xl px-4 text-sm font-semibold ${mobileViewport ? '' : 'sm:col-span-2'}`}
                      >
                        {t(locale, 'إضافة الخدمة', 'Add Service')}
                      </button>
                    </div>
                  </div>
                )}

                {activeScreen === 'calendar' && (
                  <div className="surface-2030 space-y-5 rounded-[30px] p-6">
                    <div className="flex items-center gap-3">
                      <Icon3DCalendar size={38} />
                      <h2 className="text-xl font-bold text-[var(--text-primary)]">
                        {t(locale, 'التقويم وسعة المواعيد (UTC)', 'Availability Calendar & Capacity (UTC)')}
                      </h2>
                    </div>

                    <div className="space-y-2.5">
                      {influencer.slots.map((slot) => (
                        <HoverLiftCard key={slot.id} className="flex items-center justify-between p-4">
                          <div>
                            <p className="font-mono-num text-sm font-semibold text-[var(--text-primary)]">
                              {slot.dateUtc} · {slot.windowUtc}
                            </p>
                            <p className="text-xs text-[var(--text-secondary)]">
                              {t(
                                locale,
                                `المحجوز ${slot.bookedCount} من السعة ${slot.capacity}`,
                                `Booked ${slot.bookedCount} of ${slot.capacity} capacity`,
                              )}
                            </p>
                          </div>
                        </HoverLiftCard>
                      ))}
                    </div>

                    <div className={`grid grid-cols-1 gap-3 border-t border-[var(--border-hairline)] pt-4 ${mobileViewport ? '' : 'sm:grid-cols-3'}`}>
                      <input
                        type="date"
                        value={newSlotDate}
                        onChange={(e) => setNewSlotDate(e.target.value)}
                        className="clay-inset min-h-[44px] rounded-2xl px-3.5 font-mono-num text-sm"
                      />
                      <input
                        type="text"
                        value={newSlotWindow}
                        onChange={(e) => setNewSlotWindow(e.target.value)}
                        className="clay-inset min-h-[44px] rounded-2xl px-3.5 font-mono-num text-sm"
                      />
                      <input
                        type="number"
                        min={1}
                        max={10}
                        value={newSlotCap}
                        onChange={(e) => setNewSlotCap(Number(e.target.value))}
                        className="clay-inset min-h-[44px] rounded-2xl px-3.5 font-mono-num text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          onAddSlot(newSlotDate, newSlotWindow, newSlotCap);
                          setFeedback(t(locale, 'تم فتح الموعد الجديد في التقويم.', 'New UTC slot opened.'));
                        }}
                        className={`btn-modern-primary min-h-[44px] rounded-xl px-4 text-sm font-semibold ${mobileViewport ? '' : 'sm:col-span-3'}`}
                      >
                        {t(locale, 'فتح موعد بسعة محددة', 'Open Capacity Slot')}
                      </button>
                    </div>
                  </div>
                )}

                {activeScreen === 'requests' && (
                  <div className="surface-2030 space-y-4 rounded-[30px] p-6">
                    <h2 className="text-xl font-bold text-[var(--text-primary)]">
                      {t(locale, 'طلبات الحجز الواردة (مهلة ٤٨ ساعة)', 'Incoming Requests (48h SLA)')}
                    </h2>
                    <StaggerList className="space-y-3">
                      {bookings.map((bk) => (
                        <StaggerItem key={bk.id}>
                          <HoverLiftCard className="space-y-3 p-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <p className="text-sm font-bold text-[var(--text-primary)]">
                                  <span className="font-mono-num text-[var(--accent-primary)]">{bk.bookingNumber}</span> · {bk.companyName}
                                </p>
                                <p className="text-xs text-[var(--text-secondary)]">
                                  {t(locale, bk.serviceTitleAr, bk.serviceTitleEn)} · {bk.slotDateUtc} ·{' '}
                                  {t(locale, STATUS_LABELS[bk.status].ar, STATUS_LABELS[bk.status].en)}
                                </p>
                              </div>
                              <span className="font-mono-num text-sm font-semibold text-[var(--accent-cyan)]">
                                {formatMinorUsd(bk.servicePriceMinor)}
                              </span>
                            </div>
                            <p className="text-xs text-[var(--text-secondary)]">{bk.briefText}</p>
                            {(bk.status === 'requested' || bk.status === 'countered') && (
                              <div className="flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  onClick={() => onRespondToBooking(bk.id, 'accept')}
                                  className="btn-modern-primary min-h-[38px] rounded-xl px-3.5 text-xs font-semibold"
                                >
                                  {t(locale, 'قبول (ينتقل للدفع خلال ٢٤ ساعة)', 'Accept (24h Payment Window)')}
                                </button>
                                {bk.status === 'requested' && (
                                  <button
                                    type="button"
                                    onClick={() => onRespondToBooking(bk.id, 'counter')}
                                    className="btn-modern-glass min-h-[38px] rounded-xl px-3.5 text-xs font-medium"
                                  >
                                    {t(locale, 'تقديم عرض مقابل', 'Counter Offer')}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => onRespondToBooking(bk.id, 'decline')}
                                  className="min-h-[38px] rounded-xl border border-rose-500/35 px-3.5 text-xs font-medium text-rose-400 hover:bg-rose-500/10"
                                >
                                  {t(locale, 'رفض', 'Decline')}
                                </button>
                              </div>
                            )}
                          </HoverLiftCard>
                        </StaggerItem>
                      ))}
                    </StaggerList>
                  </div>
                )}

                {activeScreen === 'deliverables' && (
                  <div className="surface-2030 space-y-5 rounded-[30px] p-6">
                    <div className="flex items-center gap-3">
                      <Icon3DRocket size={38} />
                      <h2 className="text-xl font-bold text-[var(--text-primary)]">
                        {t(locale, 'رفع المسودة الخاصة وإثبات النشر', 'Private Draft & Publish Proof')}
                      </h2>
                    </div>

                    <div className="space-y-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 p-4">
                      <p className="text-sm font-semibold text-[var(--text-primary)]">
                        {t(locale, '١. رفع مسودة خاصة (قبل الموعد بـ ٧٢ ساعة)', '1. Submit Private Draft (72h prior)')}
                      </p>
                      <textarea
                        rows={2}
                        value={draftNote}
                        onChange={(e) => setDraftNote(e.target.value)}
                        className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const target = bookings.find(
                            (b) => b.status === 'confirmed' || b.status === 'revision_requested',
                          );
                          if (!target) {
                            setFeedback(
                              t(
                                locale,
                                'لا يوجد حجز في حالة مؤكد أو مطلوب تعديل حالياً.',
                                'No booking currently in confirmed or revision_requested state.',
                              ),
                            );
                            return;
                          }
                          onSubmitDeliverable(target.id, 'draft', draftNote);
                          setFeedback(t(locale, 'تم رفع المسودة الخاصة بنجاح.', 'Private draft uploaded.'));
                        }}
                        className="btn-modern-primary min-h-[42px] rounded-xl px-4 text-xs font-semibold"
                      >
                        {t(locale, 'رفع المسودة الخاصة', 'Upload Private Draft')}
                      </button>
                    </div>

                    <div className="space-y-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 p-4">
                      <p className="text-sm font-semibold text-[var(--text-primary)]">
                        {t(
                          locale,
                          '٢. رفع إثبات النشر الخارجي (يظهر للشركة والدعم فقط)',
                          '2. Submit External Publish Proof (Visible to Company & Support only)',
                        )}
                      </p>
                      <input
                        type="url"
                        value={proofUrl}
                        onChange={(e) => setProofUrl(e.target.value)}
                        className="min-h-[42px] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 font-mono-num text-sm"
                      />
                      <label className="flex items-center gap-2 text-xs text-[var(--text-primary)]">
                        <input
                          type="checkbox"
                          checked={paidDisclosure}
                          onChange={(e) => setPaidDisclosure(e.target.checked)}
                          className="h-4 w-4 accent-[var(--accent-primary)]"
                        />
                        <span>
                          {t(
                            locale,
                            'أقر بأن الإعلان نُشر خارج التطبيق مع الإفصاح الصريح بأنه إعلان مدفوع',
                            'I confirm the post includes explicit paid partnership disclosure',
                          )}
                        </span>
                      </label>
                      <button
                        type="button"
                        disabled={!paidDisclosure}
                        onClick={() => {
                          const target = bookings.find(
                            (b) =>
                              b.status === 'approved' ||
                              (b.status === 'confirmed' && !b.requiresDraft),
                          );
                          if (!target) {
                            setFeedback(
                              t(
                                locale,
                                'يجب اعتماد المسودة أولاً (أو اختيار خدمة لا تتطلب مسودة).',
                                'Draft must be approved first (or select a no-draft service).',
                              ),
                            );
                            return;
                          }
                          onSubmitDeliverable(target.id, 'proof', proofUrl);
                          setFeedback(
                            t(
                              locale,
                              'تم رفع إثبات النشر. تبدأ مهلة ٧٢ ساعة قبل الاكتمال التلقائي.',
                              'Publish proof recorded. 72h confirmation window started.',
                            ),
                          );
                        }}
                        className="btn-modern-primary min-h-[42px] rounded-xl px-4 text-xs font-semibold disabled:opacity-45"
                      >
                        {t(locale, 'إرسال إثبات النشر', 'Submit Publish Proof')}
                      </button>
                    </div>
                  </div>
                )}

                {activeScreen === 'payout_account' && (
                  <div className="surface-2030 space-y-5 rounded-[30px] p-6">
                    <div className="flex items-center gap-3">
                      <Icon3DWallet size={38} />
                      <h2 className="text-xl font-bold text-[var(--text-primary)]">
                        {t(locale, 'حساب الصرف البنكي', 'Bank Payout Account')}
                      </h2>
                    </div>

                    {isTalentManager ? (
                      <div className="flex items-start gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 text-sm text-rose-300">
                        <Lock className="mt-0.5 h-5 w-5 shrink-0" />
                        <div>
                          <p className="font-semibold">
                            {t(
                              locale,
                              'مقيد: لا يملك مدير الأعمال صلاحية عرض أو تعديل حساب الصرف',
                              'Restricted: Talent Manager cannot view or modify payout accounts',
                            )}
                          </p>
                          <p className="mt-1 text-xs">
                            {t(
                              locale,
                              'تُدار حسابات الصرف حصراً من حساب المؤثر الموثق لحماية العوائد المالية.',
                              'Payout beneficiaries can only be edited by the verified Influencer account.',
                            )}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 p-4">
                          <p className="text-sm font-semibold text-[var(--text-primary)]">
                            USD Wire / Sandbox Beneficiary
                          </p>
                          <p className="mt-1 font-mono-num text-xs text-[var(--text-secondary)]">
                            IBAN / Routing: **** **** **** 4419 (AES-256-GCM Encrypted)
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setFeedback(
                              t(
                                locale,
                                'تم تحديث تفضيل حساب الصرف في البيئة التجريبية.',
                                'Sandbox payout beneficiary verified.',
                              ),
                            )
                          }
                          className="btn-modern-primary min-h-[44px] rounded-xl px-5 text-sm font-semibold"
                        >
                          {t(locale, 'تحديث حساب الصرف', 'Update Payout Account')}
                        </button>
                      </div>
                    )}
                  </div>
                )}
                  </>
                )}
              </ScreenTransition>
            </div>

            {mobileViewport && (
              <nav className="grid h-16 shrink-0 grid-cols-4 items-center border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]/90 px-2 backdrop-blur-xl">
                {(
                  [
                    { id: 'earnings', ar: 'الأرباح', en: 'Earnings', icon: <DollarSign className="h-5 w-5" /> },
                    { id: 'profile_photos', ar: 'صوري', en: 'Photos', icon: <ImageIcon className="h-5 w-5" /> },
                    { id: 'services', ar: 'الخدمات', en: 'Services', icon: <CheckCircle2 className="h-5 w-5" /> },
                    { id: 'calendar', ar: 'التقويم', en: 'Calendar', icon: <Calendar className="h-5 w-5" /> },
                    { id: 'requests', ar: 'الطلبات', en: 'Requests', icon: <Upload className="h-5 w-5" /> },
                  ] as const
                )
                  .filter((tab) => allowedScreens.includes(tab.id))
                  .slice(0, 4)
                  .map((tab) => {
                  const active = activeScreen === tab.id;
                  return (
                    <motion.button
                      key={tab.id}
                      whileTap={{ scale: 0.92 }}
                      type="button"
                      onClick={() => onSelectScreen(tab.id)}
                      className={`relative flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-medium transition-colors ${
                        active ? 'text-[var(--accent-cyan)]' : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="influencerMobileTab"
                          transition={{ type: 'spring', stiffness: 400, damping: 28 }}
                          className="absolute inset-x-2 top-1 bottom-1 rounded-xl bg-[var(--accent-primary)]/14"
                        />
                      )}
                      <span className="relative z-10">{tab.icon}</span>
                      <span className="relative z-10">{t(locale, tab.ar, tab.en)}</span>
                    </motion.button>
                  );
                })}
              </nav>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};
