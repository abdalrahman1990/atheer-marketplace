import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  Check,
  CreditCard,
  FileText,
  Heart,
  Home,
  Lock,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  Icon3DCalendar,
  Icon3DCreator,
  Icon3DEscrow,
  Icon3DPhoto,
  Icon3DRocket,
  Icon3DSearch,
  Icon3DTeam,
  Icon3DWallet,
} from './Icons3D';
import {
  HoverLiftCard,
  ScreenTransition,
  SpatialCard,
  StaggerItem,
  StaggerList,
} from './MotionPrimitives';
import {
  calculateBookingFinancials,
  canBookInCountry,
  canTransitionBooking,
  formatMinorUsd,
} from '../domain/bookingRules';
import { getAllowedCompanyScreens } from '../domain/permissions';
const EDITORIAL_BANNER_URL = '/src/assets/images/brand_editorial_banner_1795665662567.jpg';
import { STATUS_LABELS, t } from '../i18n/strings';
import type {
  BookingRecord,
  CompanyScreenId,
  CountryRule,
  InfluencerListing,
  Locale,
  SocialPlatform,
  UserRole,
} from '../types/miqad';

interface CompanyScreensProps {
  locale: Locale;
  role: UserRole;
  activeScreen: CompanyScreenId;
  influencers: InfluencerListing[];
  bookings: BookingRecord[];
  countries?: CountryRule[];
  favorites: string[];
  mobileViewport: boolean;
  onSelectScreen: (id: CompanyScreenId) => void;
  onToggleFavorite: (influencerId: string) => void;
  onCreateBooking: (params: {
    influencer: InfluencerListing;
    serviceId: string;
    slotId: string;
    targetCountryCode: string;
    briefText: string;
  }) => void;
  onPayBooking: (bookingId: string) => void;
  onReviewDraft: (bookingId: string, action: 'approve' | 'revise') => void;
  onConfirmComplete: (bookingId: string) => void;
}

export const CompanyScreens: React.FC<CompanyScreensProps> = ({
  locale,
  role,
  activeScreen,
  influencers,
  bookings,
  countries = [],
  favorites,
  mobileViewport,
  onSelectScreen,
  onToggleFavorite,
  onCreateBooking,
  onPayBooking,
  onReviewDraft,
  onConfirmComplete,
}) => {
  const approvedInfluencers = useMemo(
    () => influencers.filter((i) => i.profileStatus === 'approved'),
    [influencers],
  );

  const [selectedInfluencerId, setSelectedInfluencerId] = useState(
    approvedInfluencers[0]?.id ?? influencers[0].id,
  );
  const [selectedServiceId, setSelectedServiceId] = useState(influencers[0].services[0].id);
  const [selectedSlotId, setSelectedSlotId] = useState(influencers[0].slots[0].id);
  const [targetCountry, setTargetCountry] = useState('US');
  const [briefText, setBriefText] = useState(
    'حملة إطلاق مجموعة الشتاء مع التركيز على التصوير النهاري النظيف والإفصاح الإعلاني.',
  );
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  // 7-facet Search filters
  const [query, setQuery] = useState('');
  const [filterCountry, setFilterCountry] = useState<string>('ALL');
  const [filterLang, setFilterLang] = useState<string>('ALL');
  const [filterCategory, setFilterCategory] = useState<string>('ALL');
  const [filterPlatform, setFilterPlatform] = useState<string>('ALL');
  const [filterDateUtc, setFilterDateUtc] = useState<string>('');
  const [maxPriceUsd, setMaxPriceUsd] = useState<number>(3000);
  const [minFollowers, setMinFollowers] = useState<number>(0);

  const [teamMembers, setTeamMembers] = useState([
    { id: 'tm-1', name: 'أحمد السالم', email: 'ahmad@maisonlumiere.com', role: 'company_owner' as UserRole },
    { id: 'tm-2', name: 'رنا الدوسري', email: 'rana@maisonlumiere.com', role: 'company_campaign' as UserRole },
    { id: 'tm-3', name: 'كريم نصار', email: 'karim@maisonlumiere.com', role: 'company_finance' as UserRole },
  ]);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<UserRole>('company_campaign');

  const canBookOrApprove = role === 'company_owner' || role === 'company_campaign';
  const canPay = role === 'company_owner' || role === 'company_finance';
  const canManageTeam = role === 'company_owner';

  const selectedInfluencer =
    approvedInfluencers.find((i) => i.id === selectedInfluencerId) ??
    approvedInfluencers[0] ??
    influencers[0];

  const activeService =
    selectedInfluencer.services.find((s) => s.id === selectedServiceId) ??
    selectedInfluencer.services[0];

  const categories = useMemo(
    () => Array.from(new Set(approvedInfluencers.map((i) => i.categoryEn))),
    [approvedInfluencers],
  );

  const filteredInfluencers = useMemo(() => {
    return approvedInfluencers.filter((inf) => {
      const nameMatch =
        !query.trim() ||
        inf.nameAr.includes(query) ||
        inf.nameEn.toLowerCase().includes(query.toLowerCase()) ||
        inf.categoryAr.includes(query) ||
        inf.categoryEn.toLowerCase().includes(query.toLowerCase());
      const countryMatch = filterCountry === 'ALL' || inf.countryCode === filterCountry;
      const langMatch = filterLang === 'ALL' || inf.languages.includes(filterLang as 'ar' | 'en');
      const categoryMatch = filterCategory === 'ALL' || inf.categoryEn === filterCategory;
      const platformMatch =
        filterPlatform === 'ALL' ||
        inf.services.some((s) => s.platform === (filterPlatform as SocialPlatform));
      const priceMatch = inf.services.some((s) => s.priceMinor <= maxPriceUsd * 100);
      const followersMatch = inf.followersTotal >= minFollowers;
      const dateMatch =
        !filterDateUtc ||
        inf.slots.some((s) => s.dateUtc === filterDateUtc && s.bookedCount < s.capacity);
      return (
        nameMatch &&
        countryMatch &&
        langMatch &&
        categoryMatch &&
        platformMatch &&
        priceMatch &&
        followersMatch &&
        dateMatch
      );
    });
  }, [
    approvedInfluencers,
    query,
    filterCountry,
    filterLang,
    filterCategory,
    filterPlatform,
    maxPriceUsd,
    minFollowers,
    filterDateUtc,
  ]);

  const targetCountryRule = countries.find((c) => c.code === targetCountry) ?? countries[0];
  const hasLicenseForTarget = canBookInCountry(
    targetCountryRule?.adLicenseRequired ?? true,
    Boolean(selectedInfluencer?.hasValidLicenseForCountry[targetCountry]),
  );

  const awaitingPaymentBooking =
    bookings.find((b) => b.status === 'awaiting_payment') ?? bookings[0];
  const draftBooking = bookings.find((b) => b.status === 'draft_submitted') ?? bookings[0];

  const allowedScreens = useMemo(() => getAllowedCompanyScreens(role), [role]);
  const isScreenAllowed = allowedScreens.includes(activeScreen);

  const allScreens: { id: CompanyScreenId; ar: string; en: string; group: 'discover' | 'workflow' | 'finance' }[] = [
    { id: 'home', ar: 'الرئيسية', en: 'Home', group: 'discover' },
    { id: 'search', ar: 'البحث والفلاتر', en: 'Search & Filters', group: 'discover' },
    { id: 'profile', ar: 'ملف المؤثر', en: 'Creator Profile', group: 'discover' },
    { id: 'favorites', ar: 'المفضلة', en: 'Favorites', group: 'discover' },
    { id: 'calendar_brief', ar: 'التقويم والموجز', en: 'Calendar & Brief', group: 'workflow' },
    { id: 'bookings', ar: 'الحجوزات', en: 'Bookings', group: 'workflow' },
    { id: 'draft_review', ar: 'مراجعة المسودة', en: 'Draft Review', group: 'workflow' },
    { id: 'checkout', ar: 'الدفع (USD)', en: 'Checkout (USD)', group: 'finance' },
    { id: 'invoices', ar: 'الفواتير', en: 'Invoices', group: 'finance' },
    { id: 'team', ar: 'الفريق', en: 'Team', group: 'finance' },
  ];
  const screens = allScreens.filter((s) => allowedScreens.includes(s.id));

  const sidebarGroups: { key: 'discover' | 'workflow' | 'finance'; ar: string; en: string }[] = [
    { key: 'discover', ar: 'الاكتشاف والمؤثرون', en: 'Discovery' },
    { key: 'workflow', ar: 'إدارة الحجز والمسودات', en: 'Bookings & Briefs' },
    { key: 'finance', ar: 'المالية والفريق', en: 'Finance & Team' },
  ];

  const openInfluencerProfile = (inf: InfluencerListing) => {
    setSelectedInfluencerId(inf.id);
    setSelectedServiceId(inf.services[0].id);
    setSelectedSlotId(inf.slots[0]?.id ?? '');
    onSelectScreen('profile');
  };

  const approvedGalleryPhotos = selectedInfluencer.galleryPhotos.filter(
    (p) => p.status === 'approved',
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
                setFeedbackBanner(null);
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
              <Icon3DSearch size={34} />
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                {t(
                  locale,
                  `شاشات الشركة (${screens.length})`,
                  `Company Screens (${screens.length})`,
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
                            setFeedbackBanner(null);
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
                              layoutId="companySidebarActive"
                              transition={{ type: 'spring', stiffness: 440, damping: 24 }}
                              className="silver-active-surface absolute inset-0 rounded-2xl"
                            />
                          )}
                          <span className="relative z-10 whitespace-nowrap truncate">
                            {t(locale, s.ar, s.en)}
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
                  {t(locale, 'أثير · الشركة', 'Atheer · Company')}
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
                {feedbackBanner && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mb-4 rounded-xl border border-[var(--accent-cyan)]/40 bg-[var(--accent-cyan)]/10 px-4 py-3 text-sm text-[var(--text-primary)]"
                  >
                    {feedbackBanner}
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
                        'هذه الشاشة غير مصرح بها لصلاحية حسابك',
                        'Access restricted for your account role',
                      )}
                    </h2>
                    <p className="max-w-md text-xs text-[var(--text-secondary)]">
                      {t(
                        locale,
                        'لا يسمح دورك الحالي بفتح هذه الشاشة. يمكنك متابعة العمل من الشاشات المتاحة لك.',
                        'Your current role does not have permission to open this screen. Continue from your permitted screens.',
                      )}
                    </p>
                    {screens[0] && (
                      <button
                        type="button"
                        onClick={() => onSelectScreen(screens[0].id)}
                        className="btn-modern-primary min-h-[42px] rounded-xl px-5 text-xs font-semibold"
                      >
                        {t(locale, `العودة إلى ${screens[0].ar}`, `Go to ${screens[0].en}`)}
                      </button>
                    )}
                  </div>
                ) : (
                  <>
                {activeScreen === 'home' && (
                  <div className="space-y-7">
                    <div
                      className={`surface-2030 relative grid grid-cols-1 overflow-hidden rounded-[30px] ${
                        mobileViewport ? '' : 'lg:grid-cols-12 lg:items-stretch'
                      }`}
                    >
                      <div
                        className={`relative z-10 flex flex-col justify-between p-6 ${
                          mobileViewport ? '' : 'sm:p-8 lg:col-span-7'
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-2.5">
                            <Icon3DRocket size={30} floating />
                            <p className="gradient-text-modern text-xs font-bold tracking-wide">
                              {t(
                                locale,
                                'أثير · سوق الإعلانات المجدولة · USD',
                                'Atheer · Scheduled Ad Marketplace · USD',
                              )}
                            </p>
                          </div>
                          <h1 className="mt-3 text-2xl font-bold leading-snug text-[var(--text-primary)] sm:text-3xl">
                            {t(
                              locale,
                              'احجز موعد إعلانك من تقويم المؤثر مباشرة بضمان مالي كامل',
                              'Book verified creator ad slots directly with full escrow protection',
                            )}
                          </h1>
                          <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                            {t(
                              locale,
                              'ملفات مؤثرين مركزة تعرض الصور المعتمدة وباقات الخدمات فقط، دون ضجيج خلاصات الفيديو أو المنشورات.',
                              'Curated creator profiles presenting verified photos and ad services only—no distracting video feeds.',
                            )}
                          </p>
                        </div>
                        <div className="mt-6 flex flex-wrap items-center gap-3">
                          {allowedScreens.includes('search') && (
                            <button
                              type="button"
                              onClick={() => onSelectScreen('search')}
                              className="btn-modern-primary btn-float min-h-[44px] whitespace-nowrap shrink-0 rounded-xl px-5 text-sm font-semibold"
                            >
                              {t(locale, 'ابحث عن مؤثر', 'Discover Creators')}
                            </button>
                          )}
                          {allowedScreens.includes('checkout') && !allowedScreens.includes('search') && (
                            <button
                              type="button"
                              onClick={() => onSelectScreen('checkout')}
                              className="btn-modern-primary btn-float min-h-[44px] whitespace-nowrap shrink-0 rounded-xl px-5 text-sm font-semibold"
                            >
                              {t(locale, 'إتمام الدفع والفواتير', 'Checkout & Pay')}
                            </button>
                          )}
                          {allowedScreens.includes('bookings') && (
                            <button
                              type="button"
                              onClick={() => onSelectScreen('bookings')}
                              className="btn-modern-glass min-h-[44px] whitespace-nowrap shrink-0 rounded-xl px-5 text-sm font-medium"
                            >
                              {t(locale, 'متابعة الحجوزات', 'View Bookings')}
                            </button>
                          )}
                          {allowedScreens.includes('invoices') && !allowedScreens.includes('search') && (
                            <button
                              type="button"
                              onClick={() => onSelectScreen('invoices')}
                              className="btn-modern-glass min-h-[44px] whitespace-nowrap shrink-0 rounded-xl px-5 text-sm font-medium"
                            >
                              {t(locale, 'سجل الفواتير', 'Invoices')}
                            </button>
                          )}
                        </div>
                      </div>
                      <div className={`relative overflow-hidden ${mobileViewport ? 'h-40' : 'min-h-[240px] lg:col-span-5'}`}>
                        <img
                          src={EDITORIAL_BANNER_URL}
                          alt={t(locale, 'استوديو أثير التحريري', 'Atheer editorial studio')}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050814]/70 via-transparent to-transparent"
                        />
                      </div>
                    </div>

                    {/* 3D Pillar Strip */}
                    <StaggerList className={`grid grid-cols-1 gap-3.5 ${mobileViewport ? '' : 'sm:grid-cols-3'}`}>
                      <StaggerItem>
                        <HoverLiftCard className="flex items-center gap-3 p-3.5">
                          <Icon3DCalendar size={40} />
                          <div>
                            <p className="text-xs font-semibold text-[var(--text-primary)]">
                              {t(locale, 'مواعيد محمية السعة', 'Atomic UTC Slots')}
                            </p>
                            <p className="text-[11px] text-[var(--text-secondary)]">
                              {t(locale, 'حجز مباشر بدون تضارب', 'Zero double-booking')}
                            </p>
                          </div>
                        </HoverLiftCard>
                      </StaggerItem>
                      <StaggerItem>
                        <HoverLiftCard className="flex items-center gap-3 p-3.5">
                          <Icon3DEscrow size={40} />
                          <div>
                            <p className="text-xs font-semibold text-[var(--text-primary)]">
                              {t(locale, 'ضمان مالي مزدوج القيد', 'Double-Entry Escrow')}
                            </p>
                            <p className="text-[11px] text-[var(--text-secondary)]">
                              {t(locale, 'حجز المبلغ حتى التنفيذ', 'Held until verified publish')}
                            </p>
                          </div>
                        </HoverLiftCard>
                      </StaggerItem>
                      <StaggerItem>
                        <HoverLiftCard className="flex items-center gap-3 p-3.5">
                          <Icon3DCreator size={40} />
                          <div>
                            <p className="text-xs font-semibold text-[var(--text-primary)]">
                              {t(locale, 'صور وخدمات فقط', 'Photos & Services Only')}
                            </p>
                            <p className="text-[11px] text-[var(--text-secondary)]">
                              {t(locale, 'بدون تشتيت الخلاصات', 'Zero social feed noise')}
                            </p>
                          </div>
                        </HoverLiftCard>
                      </StaggerItem>
                    </StaggerList>

                    {allowedScreens.includes('search') ? (
                    <div>
                      <div className="mb-4 flex items-center justify-between">
                        <h2 className="text-lg font-bold text-[var(--text-primary)]">
                          {t(
                            locale,
                            `مؤثرون معتمدون (${approvedInfluencers.length})`,
                            `Verified Creators (${approvedInfluencers.length})`,
                          )}
                        </h2>
                        <button
                          type="button"
                          onClick={() => onSelectScreen('search')}
                          className="text-xs font-semibold text-[var(--accent-cyan)] hover:underline"
                        >
                          {t(locale, 'عرض كافة الفلاتر', 'All Filters')}
                        </button>
                      </div>

                      <StaggerList
                        className={`grid grid-cols-1 gap-5 ${
                          mobileViewport ? '' : 'sm:grid-cols-3'
                        }`}
                      >
                        {approvedInfluencers.map((inf) => (
                          <StaggerItem key={inf.id}>
                            <SpatialCard className="group overflow-hidden">
                              <div className="relative aspect-[3/4] overflow-hidden bg-[var(--bg-subtle)]">
                                <img
                                  src={inf.portraitUrl}
                                  alt={t(locale, inf.nameAr, inf.nameEn)}
                                  referrerPolicy="no-referrer"
                                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                />
                                <div
                                  aria-hidden="true"
                                  className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#050814]/80 to-transparent"
                                />
                              </div>
                              <div className="relative z-10 p-4">
                                <div className="flex items-start justify-between gap-2">
                                  <h3 className="text-base font-bold text-[var(--text-primary)]">
                                    {t(locale, inf.nameAr, inf.nameEn)}
                                  </h3>
                                  <motion.button
                                    whileTap={{ scale: 0.8 }}
                                    whileHover={{ scale: 1.15 }}
                                    type="button"
                                    aria-label={t(locale, 'إضافة للمفضلة', 'Favorite')}
                                    onClick={() => onToggleFavorite(inf.id)}
                                    className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-rose-400"
                                  >
                                    <Heart
                                      className={`h-4 w-4 transition-colors ${
                                        favorites.includes(inf.id)
                                          ? 'fill-rose-500 text-rose-500'
                                          : ''
                                      }`}
                                    />
                                  </motion.button>
                                </div>
                                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                                  {t(locale, inf.cityAr, inf.cityEn)} ·{' '}
                                  {t(locale, inf.categoryAr, inf.categoryEn)} ·{' '}
                                  <span className="font-mono-num text-[var(--accent-cyan)]">
                                    {(inf.followersTotal / 1000).toFixed(0)}K
                                  </span>
                                </p>
                                <div className="mt-3 flex items-center justify-between border-t border-[var(--border-hairline)] pt-3">
                                  <span className="font-mono-num text-sm font-semibold text-[var(--text-primary)]">
                                    {t(locale, 'من', 'From')}{' '}
                                    {formatMinorUsd(
                                      Math.min(...inf.services.map((s) => s.priceMinor)),
                                    )}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => openInfluencerProfile(inf)}
                                    className="btn-modern-primary min-h-[38px] rounded-xl px-3.5 text-xs font-semibold"
                                  >
                                    {t(locale, 'عرض الملف', 'View Profile')}
                                  </button>
                                </div>
                              </div>
                            </SpatialCard>
                          </StaggerItem>
                        ))}
                      </StaggerList>
                    </div>
                    ) : (
                      <HoverLiftCard className="p-5">
                        <h3 className="text-sm font-bold text-[var(--text-primary)]">
                          {t(locale, 'ملخص الصلاحية المالية للشركة', 'Company Finance Workspace')}
                        </h3>
                        <p className="mt-1 text-xs text-[var(--text-secondary)]">
                          {t(
                            locale,
                            'تركز صلاحيتك على اعتماد الدفع الآمن، متابعة الضمان المالي، ومراجعة الفواتير الضريبية.',
                            'Your role is scoped to escrow checkout, payment tracking, and invoice compliance.',
                          )}
                        </p>
                      </HoverLiftCard>
                    )}
                  </div>
                )}

                {activeScreen === 'search' && (
                  <div className="surface-2030 space-y-6 rounded-[30px] p-5 sm:p-6">
                    <div className="flex items-center gap-3">
                      <Icon3DSearch size={40} />
                      <div>
                        <h2 className="text-xl font-bold text-[var(--text-primary)]">
                          {t(locale, 'البحث والفلاتر المتقدمة (٧ محاور)', '7-Facet Creator Search')}
                        </h2>
                        <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                          {t(
                            locale,
                            'ابحث بالدولة، اللغة، المجال، المنصة، السعر، حجم الجمهور، والموعد المتاح.',
                            'Filter by country, language, category, platform, price, audience size, and open UTC date.',
                          )}
                        </p>
                      </div>
                    </div>

                    <div
                      className={`grid grid-cols-1 gap-3 ${
                        mobileViewport ? '' : 'sm:grid-cols-2 lg:grid-cols-3'
                      }`}
                    >
                      <div className={`relative ${mobileViewport ? '' : 'sm:col-span-2 lg:col-span-3'}`}>
                        <Search className="pointer-events-none absolute start-3.5 top-3.5 h-4 w-4 text-[var(--accent-cyan)]" />
                        <input
                          type="text"
                          value={query}
                          onChange={(e) => setQuery(e.target.value)}
                          placeholder={t(locale, 'اسم المؤثر أو المجال...', 'Creator name or category...')}
                          className="min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 ps-10 pe-4 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                        />
                      </div>

                      <select
                        value={filterCountry}
                        onChange={(e) => setFilterCountry(e.target.value)}
                        className="clay-inset min-h-[44px] rounded-2xl px-3.5 text-sm"
                      >
                        <option value="ALL">{t(locale, 'كل الدول', 'All Countries')}</option>
                        {countries.filter((c) => c.isActive).map((c) => (
                          <option key={c.code} value={c.code}>
                            {t(locale, c.nameAr, c.nameEn)}
                          </option>
                        ))}
                      </select>

                      <select
                        value={filterLang}
                        onChange={(e) => setFilterLang(e.target.value)}
                        className="clay-inset min-h-[44px] rounded-2xl px-3.5 text-sm"
                      >
                        <option value="ALL">{t(locale, 'كل اللغات', 'All Languages')}</option>
                        <option value="ar">{t(locale, 'العربية', 'Arabic')}</option>
                        <option value="en">{t(locale, 'الإنجليزية', 'English')}</option>
                      </select>

                      <select
                        value={filterCategory}
                        onChange={(e) => setFilterCategory(e.target.value)}
                        className="clay-inset min-h-[44px] rounded-2xl px-3.5 text-sm"
                      >
                        <option value="ALL">{t(locale, 'كل المجالات', 'All Categories')}</option>
                        {categories.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>

                      <select
                        value={filterPlatform}
                        onChange={(e) => setFilterPlatform(e.target.value)}
                        className="clay-inset min-h-[44px] rounded-2xl px-3.5 text-sm"
                      >
                        <option value="ALL">{t(locale, 'كل المنصات', 'All Platforms')}</option>
                        <option value="instagram">Instagram</option>
                        <option value="tiktok">TikTok</option>
                        <option value="snapchat">Snapchat</option>
                        <option value="youtube">YouTube</option>
                        <option value="x">X</option>
                      </select>

                      <input
                        type="date"
                        value={filterDateUtc}
                        onChange={(e) => setFilterDateUtc(e.target.value)}
                        aria-label={t(locale, 'الموعد المتاح UTC', 'Available Date UTC')}
                        className="min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 px-3 font-mono-num text-sm"
                      />

                      <div>
                        <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                          {t(locale, `الحد الأقصى للسعر: $${maxPriceUsd}`, `Max Price: $${maxPriceUsd}`)}
                        </label>
                        <input
                          type="range"
                          min={500}
                          max={3000}
                          step={100}
                          value={maxPriceUsd}
                          onChange={(e) => setMaxPriceUsd(Number(e.target.value))}
                          className="w-full accent-[var(--accent-primary)]"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                          {t(
                            locale,
                            `الحد الأدنى للجمهور: ${(minFollowers / 1000).toFixed(0)}K`,
                            `Min Audience: ${(minFollowers / 1000).toFixed(0)}K`,
                          )}
                        </label>
                        <input
                          type="range"
                          min={0}
                          max={1000000}
                          step={100000}
                          value={minFollowers}
                          onChange={(e) => setMinFollowers(Number(e.target.value))}
                          className="w-full accent-[var(--accent-cyan)]"
                        />
                      </div>
                    </div>

                    <div className="space-y-3">
                      {filteredInfluencers.map((inf) => (
                        <HoverLiftCard
                          key={inf.id}
                          className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="flex items-center gap-4">
                            <img
                              src={inf.portraitUrl}
                              alt={t(locale, inf.nameAr, inf.nameEn)}
                              referrerPolicy="no-referrer"
                              className="h-16 w-16 rounded-2xl object-cover"
                            />
                            <div>
                              <h3 className="font-semibold text-[var(--text-primary)]">
                                {t(locale, inf.nameAr, inf.nameEn)}
                              </h3>
                              <p className="text-xs text-[var(--text-secondary)]">
                                {inf.countryCode} · {t(locale, inf.categoryAr, inf.categoryEn)} ·{' '}
                                <span className="font-mono-num text-[var(--accent-cyan)]">
                                  {(inf.followersTotal / 1000).toFixed(0)}K
                                </span>{' '}
                                ·{' '}
                                {inf.slots.some((s) => s.bookedCount < s.capacity)
                                  ? t(locale, 'مواعيد متاحة', 'Slots open')
                                  : t(locale, 'مكتمل السعة', 'Fully booked')}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => openInfluencerProfile(inf)}
                            className="btn-modern-primary min-h-[42px] rounded-xl px-4 text-xs font-semibold"
                          >
                            {t(locale, 'عرض الصور والخدمات', 'View Photos & Services')}
                          </button>
                        </HoverLiftCard>
                      ))}
                      {filteredInfluencers.length === 0 && (
                        <p className="py-8 text-center text-sm text-[var(--text-secondary)]">
                          {t(locale, 'لا توجد نتائج مطابقة للفلاتر الحالية.', 'No creators match the selected filters.')}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {activeScreen === 'profile' && (
                  <div className="surface-2030 space-y-6 rounded-[30px] p-5 sm:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-hairline)] pb-5">
                      <div className="flex items-center gap-4">
                        <img
                          src={selectedInfluencer.portraitUrl}
                          alt={t(locale, selectedInfluencer.nameAr, selectedInfluencer.nameEn)}
                          referrerPolicy="no-referrer"
                          className="h-20 w-20 rounded-2xl object-cover ring-2 ring-[var(--accent-primary)]/40"
                        />
                        <div>
                          <h2 className="text-2xl font-bold text-[var(--text-primary)]">
                            {t(locale, selectedInfluencer.nameAr, selectedInfluencer.nameEn)}
                          </h2>
                          <p className="mt-1 text-xs text-[var(--text-secondary)]">
                            {t(locale, selectedInfluencer.cityAr, selectedInfluencer.cityEn)} ·{' '}
                            {t(locale, selectedInfluencer.categoryAr, selectedInfluencer.categoryEn)} ·{' '}
                            {t(locale, 'تقييم', 'Rating')}{' '}
                            <span className="font-mono-num text-[var(--accent-bronze)]">{selectedInfluencer.rating}</span>
                            {selectedInfluencer.licenseNumber
                              ? ` · ${t(locale, 'رخصة معتمدة', 'License')} ${selectedInfluencer.licenseNumber}`
                              : ''}
                          </p>
                        </div>
                      </div>
                      <motion.button
                        whileTap={{ scale: 0.94 }}
                        type="button"
                        onClick={() => onToggleFavorite(selectedInfluencer.id)}
                        className="btn-modern-glass flex min-h-[42px] items-center gap-2 rounded-xl px-4 text-xs font-medium"
                      >
                        <Heart
                          className={`h-4 w-4 ${
                            favorites.includes(selectedInfluencer.id)
                              ? 'fill-rose-500 text-rose-500'
                              : ''
                          }`}
                        />
                        <span>{t(locale, 'حفظ في المفضلة', 'Save Favorite')}</span>
                      </motion.button>
                    </div>

                    <div>
                      <div className="mb-3 flex items-center gap-2">
                        <Icon3DPhoto size={28} />
                        <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                          {t(
                            locale,
                            'معرض الصور المعتمدة فقط (بدون منشورات أو فيديو)',
                            'Approved Photo Gallery Only (No Posts or Video Feeds)',
                          )}
                        </h3>
                      </div>
                      <div className={`grid grid-cols-1 gap-4 ${mobileViewport ? '' : 'sm:grid-cols-2'}`}>
                        {approvedGalleryPhotos.map((photo) => (
                          <SpatialCard key={photo.id} className="group aspect-[4/3] overflow-hidden">
                            <img
                              src={photo.url}
                              alt={t(locale, 'صورة ملف المؤثر', 'Creator gallery photo')}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                          </SpatialCard>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h3 className="mb-3 text-sm font-semibold text-[var(--text-primary)]">
                        {t(locale, 'الخدمات الإعلانية المتاحة', 'Available Ad Services')}
                      </h3>
                      <div className="space-y-3">
                        {selectedInfluencer.services.map((srv) => (
                          <HoverLiftCard
                            key={srv.id}
                            className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div>
                              <h4 className="font-semibold text-[var(--text-primary)]">
                                {t(locale, srv.titleAr, srv.titleEn)}
                              </h4>
                              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                                {srv.platform.toUpperCase()} · {t(locale, srv.adFormatAr, srv.adFormatEn)} ·{' '}
                                {srv.requiresDraft
                                  ? t(locale, `يتطلب مسودة (${srv.revisionsIncluded} تعديلات)`, `Draft required (${srv.revisionsIncluded} revisions)`)
                                  : t(locale, 'بدون مسودة (نشر مباشر)', 'No draft required (Direct publish)')}{' '}
                                · {t(locale, `بقاء ${srv.retentionHours} ساعة`, `${srv.retentionHours}h retention`)}
                              </p>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="font-mono-num text-base font-bold text-[var(--accent-cyan)]">
                                {formatMinorUsd(srv.priceMinor)}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedServiceId(srv.id);
                                  onSelectScreen('calendar_brief');
                                }}
                                className="btn-modern-primary min-h-[42px] rounded-xl px-4 text-xs font-semibold"
                              >
                                {t(locale, 'احجز موعداً', 'Select Slot')}
                              </button>
                            </div>
                          </HoverLiftCard>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {activeScreen === 'favorites' && (
                  <div className="surface-2030 rounded-[30px] p-6">
                    <h2 className="mb-4 text-xl font-bold text-[var(--text-primary)]">
                      {t(locale, 'المؤثرون المحفوظون في المفضلة', 'Saved Creators')}
                    </h2>
                    <div className="space-y-3">
                      {approvedInfluencers
                        .filter((i) => favorites.includes(i.id))
                        .map((inf) => (
                          <HoverLiftCard key={inf.id} className="flex items-center justify-between p-4">
                            <div className="flex items-center gap-3">
                              <img
                                src={inf.portraitUrl}
                                alt={t(locale, inf.nameAr, inf.nameEn)}
                                referrerPolicy="no-referrer"
                                className="h-12 w-12 rounded-xl object-cover"
                              />
                              <div>
                                <p className="font-semibold text-[var(--text-primary)]">
                                  {t(locale, inf.nameAr, inf.nameEn)}
                                </p>
                                <p className="text-xs text-[var(--text-secondary)]">
                                  {t(locale, inf.cityAr, inf.cityEn)} · {t(locale, inf.categoryAr, inf.categoryEn)}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => openInfluencerProfile(inf)}
                              className="btn-modern-glass min-h-[40px] rounded-xl px-4 text-xs font-medium"
                            >
                              {t(locale, 'فتح الملف', 'Open')}
                            </button>
                          </HoverLiftCard>
                        ))}
                      {favorites.length === 0 && (
                        <p className="py-8 text-center text-sm text-[var(--text-secondary)]">
                          {t(locale, 'قائمة المفضلة فارغة حالياً.', 'No saved creators yet.')}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {activeScreen === 'calendar_brief' && (
                  <div className="surface-2030 space-y-6 rounded-[30px] p-6">
                    <div className="flex items-center gap-3">
                      <Icon3DCalendar size={40} />
                      <h2 className="text-xl font-bold text-[var(--text-primary)]">
                        {t(locale, 'اختيار الموعد وموجز الإعلان', 'Calendar Slot & Campaign Brief')}
                      </h2>
                    </div>

                    <div className={`grid grid-cols-1 gap-4 ${mobileViewport ? '' : 'sm:grid-cols-2'}`}>
                      <div>
                        <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                          {t(locale, 'دولة استهداف الإعلان', 'Target Country')}
                        </label>
                        <select
                          value={targetCountry}
                          onChange={(e) => setTargetCountry(e.target.value)}
                          className="clay-inset min-h-[44px] w-full rounded-2xl px-3.5 text-sm text-[var(--text-primary)]"
                        >
                          {countries.filter((c) => c.isActive).map((c) => (
                            <option key={c.code} value={c.code}>
                              {t(locale, c.nameAr, c.nameEn)}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                          {t(locale, 'الخدمة المختارة', 'Selected Service')}
                        </label>
                        <select
                          value={activeService.id}
                          onChange={(e) => setSelectedServiceId(e.target.value)}
                          className="clay-inset min-h-[44px] w-full rounded-2xl px-3.5 text-sm text-[var(--text-primary)]"
                        >
                          {selectedInfluencer.services.map((s) => (
                            <option key={s.id} value={s.id}>
                              {t(locale, s.titleAr, s.titleEn)} ({formatMinorUsd(s.priceMinor)})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {!hasLicenseForTarget && (
                      <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/35 bg-rose-500/10 p-4 text-sm text-rose-300">
                        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>
                          {t(
                            locale,
                            `لا يمكن الحجز لدولة ${targetCountry}: هذه الدولة تشترط رخصة إعلان سارية والمؤثر لا يملك رخصة معتمدة لها.`,
                            `Booking blocked for ${targetCountry}: Ad license required and creator has no verified license for this country.`,
                          )}
                        </span>
                      </div>
                    )}

                    <div>
                      <label className="mb-2 block text-xs font-medium text-[var(--text-secondary)]">
                        {t(locale, 'المواعيد المتاحة بتوقيت UTC (السعة محمية ذرياً)', 'Available UTC Slots (Atomic Capacity)')}
                      </label>
                      <div className={`grid grid-cols-1 gap-3 ${mobileViewport ? '' : 'sm:grid-cols-3'}`}>
                        {selectedInfluencer.slots.map((slot) => {
                          const isFull = slot.bookedCount >= slot.capacity;
                          const isSelected = selectedSlotId === slot.id;
                          return (
                            <motion.button
                              key={slot.id}
                              whileHover={!isFull ? { y: -2, scale: 1.02 } : undefined}
                              whileTap={!isFull ? { scale: 0.97 } : undefined}
                              type="button"
                              disabled={isFull}
                              onClick={() => setSelectedSlotId(slot.id)}
                              className={`rounded-2xl border p-3.5 text-start transition-all ${
                                isFull
                                  ? 'cursor-not-allowed opacity-45 border-[var(--border-hairline)]'
                                  : isSelected
                                  ? 'border-[var(--border-glow)] bg-[var(--bg-subtle)] shadow-[0_10px_22px_-6px_rgba(100,116,139,0.34)]'
                                  : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)]/60 hover:border-[var(--border-glow)] hover:shadow-[0_8px_18px_-6px_rgba(15,23,42,0.12)]'
                              }`}
                            >
                              <div className="font-mono-num text-sm font-semibold text-[var(--text-primary)]">
                                {slot.dateUtc}
                              </div>
                              <div className="mt-1 font-mono-num text-xs text-[var(--text-secondary)]">
                                {slot.windowUtc}
                              </div>
                              <div className="mt-2 text-xs text-[var(--accent-cyan)]">
                                {isFull
                                  ? t(locale, 'ممتلئ السعة', 'Capacity full')
                                  : t(
                                      locale,
                                      `متاح ${slot.capacity - slot.bookedCount} من ${slot.capacity}`,
                                      `${slot.capacity - slot.bookedCount} of ${slot.capacity} left`,
                                    )}
                              </div>
                            </motion.button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                        {t(locale, 'موجز الإعلان (Brief)', 'Campaign Brief')}
                      </label>
                      <textarea
                        rows={3}
                        value={briefText}
                        onChange={(e) => setBriefText(e.target.value)}
                        className="clay-inset w-full rounded-2xl p-3.5 text-sm text-[var(--text-primary)]"
                      />
                    </div>

                    <button
                      type="button"
                      disabled={!hasLicenseForTarget || !canBookOrApprove}
                      onClick={() => {
                        onCreateBooking({
                          influencer: selectedInfluencer,
                          serviceId: activeService.id,
                          slotId: selectedSlotId,
                          targetCountryCode: targetCountry,
                          briefText,
                        });
                        setFeedbackBanner(
                          t(
                            locale,
                            'تم إرسال طلب الحجز (مهلة ٤٨ ساعة للمؤثر للقبول أو العرض المقابل).',
                            'Booking request sent (48h creator SLA to accept, counter, or decline).',
                          ),
                        );
                      }}
                      className="btn-modern-primary min-h-[48px] w-full rounded-xl px-5 text-sm font-semibold disabled:opacity-45"
                    >
                      {!canBookOrApprove
                        ? t(locale, 'صلاحية الحجز محصورة بالمالك ومسؤول الحملات', 'Booking restricted to Owner or Campaign Manager')
                        : t(locale, 'إرسال طلب الحجز الآن', 'Submit Booking Request')}
                    </button>
                  </div>
                )}

                {activeScreen === 'checkout' && (
                  <div className="surface-2030 space-y-6 rounded-[30px] p-6">
                    <div className="flex items-center gap-3">
                      <Icon3DWallet size={40} />
                      <h2 className="text-xl font-bold text-[var(--text-primary)]">
                        {t(locale, 'الدفع وتأكيد الحجز (بيئة USD التجريبية)', 'Escrow Checkout (USD Sandbox)')}
                      </h2>
                    </div>

                    {(() => {
                      const fin = calculateBookingFinancials(
                        awaitingPaymentBooking.servicePriceMinor,
                        awaitingPaymentBooking.commissionBps,
                        awaitingPaymentBooking.buyerFeeBps,
                      );
                      return (
                        <div className="space-y-4">
                          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 p-4">
                            <p className="text-sm font-semibold text-[var(--text-primary)]">
                              {awaitingPaymentBooking.bookingNumber} ·{' '}
                              {t(
                                locale,
                                awaitingPaymentBooking.influencerNameAr,
                                awaitingPaymentBooking.influencerNameEn,
                              )}
                            </p>
                            <p className="mt-1 text-xs text-[var(--text-secondary)]">
                              {t(
                                locale,
                                awaitingPaymentBooking.serviceTitleAr,
                                awaitingPaymentBooking.serviceTitleEn,
                              )}{' '}
                              · {awaitingPaymentBooking.slotDateUtc}
                            </p>

                            <div className="mt-4 space-y-2 border-t border-[var(--border-hairline)] pt-3 text-sm">
                              <div className="flex justify-between">
                                <span className="text-[var(--text-secondary)]">
                                  {t(locale, 'سعر الخدمة', 'Service Price')}
                                </span>
                                <span className="font-mono-num text-[var(--text-primary)]">
                                  {formatMinorUsd(fin.servicePriceMinor)}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-[var(--text-secondary)]">
                                  {t(locale, 'رسم الشركة (٥٪)', 'Company Fee (5%)')}
                                </span>
                                <span className="font-mono-num text-[var(--text-primary)]">
                                  {formatMinorUsd(fin.buyerFeeMinor)}
                                </span>
                              </div>
                              <div className="flex justify-between border-t border-[var(--border-hairline)] pt-2 font-bold">
                                <span>{t(locale, 'الإجمالي المستحق للدفع', 'Total Charged')}</span>
                                <span className="font-mono-num text-[var(--accent-cyan)]">
                                  {formatMinorUsd(fin.totalChargedMinor)}
                                </span>
                              </div>
                            </div>
                          </div>

                          <p className="text-xs text-[var(--text-secondary)]">
                            {t(
                              locale,
                              'لا يتم تخزين بيانات البطاقة. تتم العملية عبر محاكي الدفع التجريبي وتُسجل في دفتر القيد المزدوج.',
                              'Card data is never stored. Captured via swappable USD sandbox gateway and held in double-entry escrow.',
                            )}
                          </p>

                          <button
                            type="button"
                            disabled={!canPay}
                            onClick={() => {
                              onPayBooking(awaitingPaymentBooking.id);
                              setFeedbackBanner(
                                t(
                                  locale,
                                  'تم الدفع في البيئة التجريبية وتأكيد الحجز وإصدار العقد.',
                                  'Sandbox payment captured, booking confirmed, and contract generated.',
                                ),
                              );
                            }}
                            className="btn-modern-primary min-h-[48px] w-full rounded-xl px-5 text-sm font-semibold disabled:opacity-45"
                          >
                            {!canPay
                              ? t(locale, 'الدفع متاح للمالك أو المسؤول المالي فقط', 'Payment restricted to Owner or Finance Manager')
                              : t(
                                  locale,
                                  `دفع ${formatMinorUsd(fin.totalChargedMinor)} وتأكيد الحجز`,
                                  `Pay ${formatMinorUsd(fin.totalChargedMinor)} & Confirm Booking`,
                                )}
                          </button>
                        </div>
                      );
                    })()}
                  </div>
                )}

                {activeScreen === 'bookings' && (
                  <div className="surface-2030 space-y-4 rounded-[30px] p-6">
                    <div className="flex items-center gap-3">
                      <Icon3DEscrow size={38} />
                      <h2 className="text-xl font-bold text-[var(--text-primary)]">
                        {t(locale, 'الحجوزات وحالات التنفيذ', 'Bookings & Lifecycle')}
                      </h2>
                    </div>
                    <StaggerList className="space-y-3">
                      {bookings.map((bk) => {
                        const canComplete = canTransitionBooking(bk.status, 'completed', {
                          requiresDraft: bk.requiresDraft,
                          revisionsUsed: bk.revisionsUsed,
                          revisionsAllowed: bk.revisionsAllowed,
                        }).allowed;
                        return (
                          <StaggerItem key={bk.id}>
                            <HoverLiftCard className="space-y-3 p-4">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                  <p className="text-sm font-bold text-[var(--text-primary)]">
                                    <span className="font-mono-num text-[var(--accent-primary)]">{bk.bookingNumber}</span> ·{' '}
                                    {t(locale, bk.influencerNameAr, bk.influencerNameEn)}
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
                              <p className="text-xs text-[var(--accent-bronze)]">
                                {t(locale, bk.deadlineLabelAr, bk.deadlineLabelEn)}
                              </p>
                              <div className="flex flex-wrap gap-2">
                                {bk.status === 'draft_submitted' && allowedScreens.includes('draft_review') && (
                                  <button
                                    type="button"
                                    onClick={() => onSelectScreen('draft_review')}
                                    className="btn-modern-primary min-h-[38px] rounded-xl px-3.5 text-xs font-semibold"
                                  >
                                    {t(locale, 'مراجعة المسودة', 'Review Draft')}
                                  </button>
                                )}
                                {bk.status === 'awaiting_payment' && allowedScreens.includes('checkout') && (
                                  <button
                                    type="button"
                                    onClick={() => onSelectScreen('checkout')}
                                    className="btn-modern-primary min-h-[38px] rounded-xl px-3.5 text-xs font-semibold"
                                  >
                                    {t(locale, 'إتمام الدفع', 'Complete Payment')}
                                  </button>
                                )}
                                {canComplete && canBookOrApprove && (
                                  <button
                                    type="button"
                                    onClick={() => onConfirmComplete(bk.id)}
                                    className="btn-modern-glass min-h-[38px] rounded-xl px-3.5 text-xs font-medium"
                                  >
                                    {t(locale, 'تأكيد الإتمام وصرف المستحق', 'Confirm Completion & Release')}
                                  </button>
                                )}
                              </div>
                            </HoverLiftCard>
                          </StaggerItem>
                        );
                      })}
                    </StaggerList>
                  </div>
                )}

                {activeScreen === 'draft_review' && (
                  <div className="surface-2030 space-y-5 rounded-[30px] p-6">
                    <h2 className="text-xl font-bold text-[var(--text-primary)]">
                      {t(locale, 'مراجعة المسودة الخاصة', 'Private Draft Review')}
                    </h2>
                    <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 p-4">
                      <p className="text-sm font-semibold text-[var(--text-primary)]">
                        {draftBooking.bookingNumber} ·{' '}
                        {t(locale, draftBooking.influencerNameAr, draftBooking.influencerNameEn)}
                      </p>
                      <p className="mt-2 text-sm text-[var(--text-secondary)]">
                        {draftBooking.draftCaption ??
                          t(locale, 'مسودة جاهزة للمعاينة قبل النشر الخارجي.', 'Draft ready for review prior to external publish.')}
                      </p>
                      <p className="mt-2 font-mono-num text-xs text-[var(--accent-cyan)]">
                        {t(
                          locale,
                          `التعديلات المستخدمة: ${draftBooking.revisionsUsed} / ${draftBooking.revisionsAllowed}`,
                          `Revisions used: ${draftBooking.revisionsUsed} / ${draftBooking.revisionsAllowed}`,
                        )}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        disabled={!canBookOrApprove || draftBooking.status !== 'draft_submitted'}
                        onClick={() => {
                          onReviewDraft(draftBooking.id, 'approve');
                          setFeedbackBanner(
                            t(locale, 'تم اعتماد المسودة ويمكن للمؤثر النشر الآن.', 'Draft approved; creator may proceed to publish.'),
                          );
                        }}
                        className="btn-modern-primary flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold disabled:opacity-45"
                      >
                        <Check className="h-4 w-4" />
                        <span>{t(locale, 'اعتماد المسودة', 'Approve Draft')}</span>
                      </button>
                      <button
                        type="button"
                        disabled={
                          !canBookOrApprove ||
                          draftBooking.status !== 'draft_submitted' ||
                          draftBooking.revisionsUsed >= draftBooking.revisionsAllowed
                        }
                        onClick={() => {
                          onReviewDraft(draftBooking.id, 'revise');
                          setFeedbackBanner(
                            t(locale, 'تم إرسال طلب التعديل إلى المؤثر.', 'Revision request sent to creator.'),
                          );
                        }}
                        className="btn-modern-glass min-h-[46px] flex-1 rounded-xl px-4 text-sm font-medium disabled:opacity-45"
                      >
                        {t(locale, 'طلب تعديل', 'Request Revision')}
                      </button>
                    </div>
                  </div>
                )}

                {activeScreen === 'invoices' && (
                  <div className="surface-2030 space-y-4 rounded-[30px] p-6">
                    <div className="flex items-center gap-3">
                      <Icon3DWallet size={38} />
                      <h2 className="text-xl font-bold text-[var(--text-primary)]">
                        {t(locale, 'الفواتير وكشوف الدفع', 'Invoices & Payment Statements')}
                      </h2>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[520px] text-start text-sm">
                        <thead>
                          <tr className="border-b border-[var(--border-hairline)] text-xs text-[var(--text-secondary)]">
                            <th className="py-2.5 text-start">{t(locale, 'رقم الفاتورة', 'Invoice')}</th>
                            <th className="py-2.5 text-start">{t(locale, 'الحجز', 'Booking')}</th>
                            <th className="py-2.5 text-end">{t(locale, 'الخدمة', 'Service')}</th>
                            <th className="py-2.5 text-end">{t(locale, 'رسم ٥٪', '5% Fee')}</th>
                            <th className="py-2.5 text-end">{t(locale, 'الإجمالي', 'Total')}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--border-hairline)]">
                          {bookings.map((b, i) => {
                            const fin = calculateBookingFinancials(
                              b.servicePriceMinor,
                              b.commissionBps,
                              b.buyerFeeBps,
                            );
                            return (
                              <tr key={b.id} className="transition-colors hover:bg-[var(--accent-primary)]/8">
                                <td className="py-3 font-mono-num text-[var(--accent-primary)]">INV-2026-0{i + 1}</td>
                                <td className="py-3 font-mono-num">{b.bookingNumber}</td>
                                <td className="py-3 text-end font-mono-num">
                                  {formatMinorUsd(fin.servicePriceMinor)}
                                </td>
                                <td className="py-3 text-end font-mono-num">
                                  {formatMinorUsd(fin.buyerFeeMinor)}
                                </td>
                                <td className="py-3 text-end font-mono-num font-semibold text-[var(--accent-cyan)]">
                                  {formatMinorUsd(fin.totalChargedMinor)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {activeScreen === 'team' && (
                  <div className="surface-2030 space-y-5 rounded-[30px] p-6">
                    <div className="flex items-center gap-3">
                      <Icon3DTeam size={38} />
                      <h2 className="text-xl font-bold text-[var(--text-primary)]">
                        {t(locale, 'فريق الشركة والصلاحيات', 'Company Team & Roles')}
                      </h2>
                    </div>

                    <div className="space-y-2.5">
                      {teamMembers.map((m) => (
                        <HoverLiftCard key={m.id} className="flex items-center justify-between p-3.5">
                          <div>
                            <p className="text-sm font-semibold text-[var(--text-primary)]">{m.name}</p>
                            <p className="text-xs text-[var(--text-secondary)]">{m.email}</p>
                          </div>
                          <span className="text-xs font-medium text-[var(--accent-cyan)]">
                            {m.role === 'company_owner'
                              ? t(locale, 'مالك (كل الصلاحيات)', 'Owner (All)')
                              : m.role === 'company_campaign'
                              ? t(locale, 'مسؤول حملات', 'Campaign Manager')
                              : t(locale, 'مسؤول مالي', 'Finance Manager')}
                          </span>
                        </HoverLiftCard>
                      ))}
                    </div>

                    {canManageTeam ? (
                      <div className="flex flex-wrap gap-2 border-t border-[var(--border-hairline)] pt-4">
                        <input
                          type="email"
                          value={inviteEmail}
                          onChange={(e) => setInviteEmail(e.target.value)}
                          placeholder={t(locale, 'بريد العضو الجديد...', 'Team member email...')}
                          className="clay-inset min-h-[42px] flex-1 rounded-2xl px-3.5 text-sm"
                        />
                        <select
                          value={inviteRole}
                          onChange={(e) => setInviteRole(e.target.value as UserRole)}
                          className="clay-inset min-h-[42px] rounded-2xl px-3 text-xs"
                        >
                          <option value="company_campaign">{t(locale, 'مسؤول حملات', 'Campaign Mgr')}</option>
                          <option value="company_finance">{t(locale, 'مسؤول مالي', 'Finance Mgr')}</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => {
                            if (!inviteEmail.trim()) return;
                            setTeamMembers((prev) => [
                              ...prev,
                              {
                                id: `tm-${Date.now()}`,
                                name: inviteEmail.split('@')[0],
                                email: inviteEmail.trim(),
                                role: inviteRole,
                              },
                            ]);
                            setInviteEmail('');
                          }}
                          className="btn-modern-primary min-h-[42px] rounded-xl px-4 text-xs font-semibold"
                        >
                          {t(locale, 'دعوة عضو', 'Invite Member')}
                        </button>
                      </div>
                    ) : (
                      <p className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                        <Lock className="h-3.5 w-3.5" />
                        <span>
                          {t(
                            locale,
                            'إدارة دعوات الفريق متاحة لمالك الشركة فقط.',
                            'Team invitations are restricted to the Company Owner.',
                          )}
                        </span>
                      </p>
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
                    { id: 'home', ar: 'الرئيسية', en: 'Home', icon: <Home className="h-5 w-5" /> },
                    { id: 'search', ar: 'البحث', en: 'Search', icon: <Search className="h-5 w-5" /> },
                    { id: 'checkout', ar: 'الدفع', en: 'Pay', icon: <CreditCard className="h-5 w-5" /> },
                    { id: 'bookings', ar: 'الحجوزات', en: 'Bookings', icon: <Briefcase className="h-5 w-5" /> },
                    { id: 'favorites', ar: 'المفضلة', en: 'Saved', icon: <Heart className="h-5 w-5" /> },
                    { id: 'invoices', ar: 'الفواتير', en: 'Invoices', icon: <FileText className="h-5 w-5" /> },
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
                          layoutId="companyMobileTab"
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
