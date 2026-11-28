import React, { useEffect, useState } from 'react';
import { Bell, CheckCheck, Lock, Mail, MessageSquare, Send, ShieldAlert, Trash2, UserCheck } from 'lucide-react';
import { motion } from 'motion/react';
import { Icon3DChat, Icon3DEscrow, Icon3DRocket, Icon3DTeam } from './Icons3D';
import { HoverLiftCard, ScreenTransition, StaggerItem, StaggerList } from './MotionPrimitives';
import { maskContactDetails } from '../domain/bookingRules';
import { getAllowedSharedScreens } from '../domain/permissions';
import { ROLE_LABELS, t } from '../i18n/strings';
import type {
  ChatMessage,
  Locale,
  NotificationRecord,
  SharedScreenId,
  ThemeMode,
  UserRole,
} from '../types/miqad';

interface SharedScreensProps {
  locale: Locale;
  theme: ThemeMode;
  role: UserRole;
  activeScreen: SharedScreenId;
  messages: ChatMessage[];
  notifications?: NotificationRecord[];
  isThreadPaidFromServer?: boolean;
  mobileViewport: boolean;
  onSelectScreen: (id: SharedScreenId) => void;
  onChangeRole: (role: UserRole) => void;
  onToggleLocale: () => void;
  onToggleTheme: () => void;
  onSendMessage: (rawBody: string) => void;
  onMarkNotificationRead?: (id: string) => void;
  onMarkAllNotificationsRead?: () => void;
  onAuthComplete: (email: string, provider: 'email' | 'apple' | 'google') => void;
}

export const SharedScreens: React.FC<SharedScreensProps> = ({
  locale,
  theme,
  role,
  activeScreen,
  messages,
  notifications = [],
  isThreadPaidFromServer = false,
  mobileViewport,
  onSelectScreen,
  onChangeRole,
  onToggleLocale,
  onToggleTheme,
  onSendMessage,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onAuthComplete,
}) => {
  const [authMode, setAuthMode] = useState<'email' | 'apple' | 'google'>('email');
  const [emailInput, setEmailInput] = useState('campaigns@maisonlumiere.com');
  const [authBanner, setAuthBanner] = useState<string | null>(null);
  const [isPaidThread, setIsPaidThread] = useState(isThreadPaidFromServer);
  const [notifFilter, setNotifFilter] = useState<'all' | 'unread'>('all');
  const [draftMsg, setDraftMsg] = useState('');
  const [deleteStep, setDeleteStep] = useState<'idle' | 'confirmed'>('idle');
  const [reportNote, setReportNote] = useState<string | null>(null);

  useEffect(() => {
    setIsPaidThread(isThreadPaidFromServer);
  }, [isThreadPaidFromServer]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const visibleNotifications =
    notifFilter === 'unread' ? notifications.filter((n) => !n.isRead) : notifications;

  const allowedShared = getAllowedSharedScreens(role);
  const allScreens: { id: SharedScreenId; ar: string; en: string }[] = [
    { id: 'auth', ar: 'التسجيل والدخول', en: 'Sign In & Up' },
    { id: 'role_picker', ar: 'نوع الحساب', en: 'Account Type' },
    { id: 'chat', ar: 'المحادثات', en: 'Messages' },
    { id: 'notifications', ar: 'الإشعارات', en: 'Notifications' },
    { id: 'settings', ar: 'الإعدادات', en: 'Settings' },
    { id: 'delete_account', ar: 'حذف الحساب', en: 'Delete Account' },
  ];
  const screens = allScreens.filter((s) => allowedShared.includes(s.id));
  const resolvedScreen: SharedScreenId = allowedShared.includes(activeScreen)
    ? activeScreen
    : 'chat';

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftMsg.trim()) return;
    onSendMessage(draftMsg.trim());
    setDraftMsg('');
  };

  return (
    <div className="mx-auto max-w-7xl px-3 py-5 sm:px-6 sm:py-8">
      {/* Mobile / Tablet Spatial Horizontal Tab Strip */}
      <div className="no-scrollbar mb-4 flex items-center gap-2 overflow-x-auto pb-1 lg:hidden">
        {screens.map((s) => {
          const isActive = resolvedScreen === s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => onSelectScreen(s.id)}
              className={`flex min-h-[44px] items-center gap-2 whitespace-nowrap shrink-0 rounded-2xl px-4 text-xs font-semibold transition-all ${
                isActive
                  ? 'btn-modern-primary'
                  : 'btn-modern-glass text-[var(--text-secondary)]'
              }`}
            >
              <span>{t(locale, s.ar, s.en)}</span>
              {s.id === 'notifications' && unreadCount > 0 && (
                <span
                  className={`font-mono-num inline-flex h-5 min-w-5 items-center justify-center rounded-md px-1 text-[10px] font-bold ${
                    isActive ? 'bg-white/25 text-white' : 'bg-[var(--accent-bronze)] text-white'
                  }`}
                >
                  {unreadCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
        {/* Screen Directory Sidebar */}
        <aside className="hidden lg:block lg:col-span-3">
          <div className="surface-2030 lg:sticky lg:top-24 rounded-[28px] p-4">
            <div className="mb-3 flex items-center gap-2.5">
              <Icon3DChat size={34} />
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                {t(locale, 'التواصل والإعدادات', 'Messages & Settings')}
              </h2>
            </div>
            <div className="space-y-1.5">
              {screens.map((s) => {
                const isActive = resolvedScreen === s.id;
                return (
                  <motion.button
                    key={s.id}
                    whileHover={{ x: locale === 'ar' ? -4 : 4, scale: 1.01 }}
                    whileTap={{ scale: 0.96 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 18 }}
                    type="button"
                    onClick={() => onSelectScreen(s.id)}
                    className={`relative flex min-h-[44px] w-full items-center justify-between rounded-2xl px-3.5 text-sm transition-colors ${
                      isActive
                        ? 'text-[#0f172a] font-bold'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="sharedSidebarActive"
                        transition={{ type: 'spring', stiffness: 440, damping: 24 }}
                        className="silver-active-surface absolute inset-0 rounded-2xl"
                      />
                    )}
                    <span className="relative z-10">{t(locale, s.ar, s.en)}</span>
                    {s.id === 'notifications' && unreadCount > 0 && (
                      <span
                        className={`font-mono-num relative z-10 inline-flex h-5 min-w-5 items-center justify-center rounded-md px-1 text-[10px] font-bold ${
                          isActive
                            ? 'bg-[#0f172a]/15 text-[#0f172a]'
                            : 'bg-[var(--accent-bronze)] text-white'
                        }`}
                      >
                        {unreadCount}
                      </span>
                    )}
                  </motion.button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Interactive Spatial Screen Canvas */}
        <main className="lg:col-span-9">
          <ScreenTransition screenKey={activeScreen}>
            <div
              className={`surface-2030 mx-auto rounded-[30px] p-5 sm:p-8 ${
                mobileViewport ? 'phone-bezel-2030 max-w-[412px]' : 'max-w-3xl'
              }`}
            >
              {resolvedScreen === 'auth' && (
                <div className="mb-5 flex items-center gap-3.5">
                  <Icon3DEscrow size={44} floating />
                  <div>
                    <span className="gradient-text-modern text-xs font-bold tracking-wide">
                      {t(locale, 'أثير · هوية رقمية موثقة', 'Atheer · Verified Digital Identity')}
                    </span>
                    <p className="text-[11px] text-[var(--text-secondary)]">
                      {t(locale, 'تسجيل دخول محمي ومشفر', 'Encrypted multi-provider access')}
                    </p>
                  </div>
                </div>
              )}
              {authBanner && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-4 rounded-xl border border-emerald-400/35 bg-emerald-500/12 px-4 py-2.5 text-xs text-[var(--text-primary)]"
                >
                  {authBanner}
                </motion.div>
              )}

              {resolvedScreen === 'auth' && (
                <div className="space-y-6">
                  <div>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {t(locale, 'الدخول الموحد · بريد إلكتروني · Apple · Google', 'Unified Auth · Email · Apple · Google')}
                    </p>
                    <h3 className="mt-1 text-2xl font-bold text-[var(--text-primary)]">
                      {t(locale, 'مرحباً بك في أثير', 'Welcome to Atheer')}
                    </h3>
                  </div>

                  <div className="grid grid-cols-3 gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1">
                    {(['email', 'apple', 'google'] as const).map((provider) => (
                      <motion.button
                        key={provider}
                        whileTap={{ scale: 0.96 }}
                        type="button"
                        onClick={() => setAuthMode(provider)}
                        className={`min-h-[42px] rounded-lg text-xs transition-all ${
                          authMode === provider
                            ? 'silver-active-surface font-bold text-[#0f172a]'
                            : 'font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {provider === 'email'
                          ? t(locale, 'البريد', 'Email')
                          : provider === 'apple'
                          ? 'Apple ID'
                          : 'Google'}
                      </motion.button>
                    ))}
                  </div>

                  {authMode === 'email' ? (
                    <div className="space-y-4">
                      <div>
                        <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                          {t(locale, 'البريد الإلكتروني', 'Email Address')}
                        </label>
                        <input
                          type="email"
                          value={emailInput}
                          onChange={(e) => setEmailInput(e.target.value)}
                          className="clay-inset min-h-[44px] w-full rounded-2xl px-4 text-sm text-[var(--text-primary)]"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                          {t(locale, 'كلمة المرور', 'Password')}
                        </label>
                        <input
                          type="password"
                          defaultValue="••••••••••••"
                          className="clay-inset min-h-[44px] w-full rounded-2xl px-4 text-sm text-[var(--text-primary)]"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onAuthComplete(emailInput, 'email');
                          setAuthBanner(
                            t(
                              locale,
                              `تم تسجيل دخول ${emailInput} في أثير. اختر نوع الحساب للمتابعة.`,
                              `Signed in as ${emailInput}. Select your account type.`,
                            ),
                          );
                          onSelectScreen('role_picker');
                        }}
                        className="btn-modern-primary flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold"
                      >
                        <Mail className="h-4 w-4" />
                        <span>{t(locale, 'متابعة إلى اختيار نوع الحساب', 'Continue to Account Type')}</span>
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 p-6 text-center">
                      <Icon3DRocket size={46} className="mx-auto" floating />
                      <p className="text-sm text-[var(--text-secondary)]">
                        {authMode === 'apple'
                          ? t(locale, 'مصادقة Apple الآمنة عبر رمز الهوية المعتمد.', 'Secure Sign in with Apple identity token flow.')
                          : t(locale, 'مصادقة Google OAuth الموثقة للحسابات الشخصية والشركات.', 'Verified Google OAuth authentication for creators and brands.')}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          onAuthComplete(`${authMode}-user@atheer.app`, authMode);
                          setAuthBanner(
                            t(
                              locale,
                              `تمت المصادقة عبر ${authMode === 'apple' ? 'Apple' : 'Google'}.`,
                              `Authenticated via ${authMode === 'apple' ? 'Apple' : 'Google'}.`,
                            ),
                          );
                          onSelectScreen('role_picker');
                        }}
                        className="btn-modern-primary min-h-[48px] w-full rounded-xl px-4 text-sm font-semibold"
                      >
                        {t(locale, `الدخول عبر ${authMode === 'apple' ? 'Apple' : 'Google'}`, `Continue with ${authMode === 'apple' ? 'Apple' : 'Google'}`)}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {resolvedScreen === 'role_picker' && (
                <div className="space-y-5">
                  <div className="flex items-center gap-3">
                    <Icon3DTeam size={40} />
                    <div>
                      <h3 className="text-xl font-bold text-[var(--text-primary)]">
                        {t(locale, 'اختر نوع الحساب والصلاحية', 'Select Account Type & Role')}
                      </h3>
                      <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                        {t(
                          locale,
                          'يُحدد الدور صلاحيات الوصول إلى التقويم، العقود، والدفع.',
                          'Your role determines permissions across calendar, briefs, and payouts.',
                        )}
                      </p>
                    </div>
                  </div>

                  <StaggerList className="space-y-2.5">
                    {(
                      [
                        'company_owner',
                        'influencer',
                        'admin_super',
                      ] as UserRole[]
                    ).map((r) => (
                      <StaggerItem key={r}>
                        <motion.button
                          whileHover={{ y: -2, scale: 1.01 }}
                          whileTap={{ scale: 0.98 }}
                          type="button"
                          onClick={() => onChangeRole(r)}
                          className={`flex min-h-[56px] w-full items-center justify-between rounded-xl border px-4 py-3 text-start transition-all ${
                            role === r
                              ? 'border-[var(--border-glow)] bg-[var(--bg-subtle)] shadow-[0_8px_20px_-6px_rgba(100,116,139,0.34)]'
                              : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)]/55 hover:border-[var(--border-glow)]'
                          }`}
                        >
                          <div>
                            <div className="text-sm font-semibold text-[var(--text-primary)]">
                              {locale === 'ar' ? ROLE_LABELS[r].ar : ROLE_LABELS[r].en}
                            </div>
                            <div className="text-xs text-[var(--text-secondary)]">
                              {r === 'talent_manager'
                                ? t(locale, 'الطلبات والتقويم والمحادثة دون تغيير حساب الصرف', 'Requests, calendar & chat without payout edits')
                                : r === 'company_finance'
                                ? t(locale, 'الدفع والفواتير والاسترداد فقط', 'Payments, invoices & refunds')
                                : r === 'company_campaign'
                                ? t(locale, 'البحث والحجز واعتماد المسودة', 'Search, booking & draft approval')
                                : t(locale, 'صلاحيات كاملة للحساب', 'Full account capabilities')}
                            </div>
                          </div>
                          {role === r && <UserCheck className="h-5 w-5 text-[var(--accent-cyan)]" />}
                        </motion.button>
                      </StaggerItem>
                    ))}
                  </StaggerList>
                </div>
              )}

              {resolvedScreen === 'notifications' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Bell className="h-5 w-5 text-[var(--accent-primary)]" />
                      <h3 className="text-xl font-bold text-[var(--text-primary)]">
                        {t(locale, 'الإشعارات والتنبيهات', 'Notifications & Alerts')}
                      </h3>
                      {unreadCount > 0 && (
                        <span className="font-mono-num rounded-md bg-[var(--accent-bronze)] px-2 py-0.5 text-[11px] font-bold text-white">
                          {unreadCount}
                        </span>
                      )}
                    </div>

                    {unreadCount > 0 && onMarkAllNotificationsRead && (
                      <button
                        type="button"
                        onClick={onMarkAllNotificationsRead}
                        className="btn-modern-glass flex min-h-[36px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-[var(--accent-primary)]"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        <span>{t(locale, 'تحديد الكل كمقروء', 'Mark all read')}</span>
                      </button>
                    )}
                  </div>

                  <div className="clay-inset grid grid-cols-2 gap-1.5 rounded-2xl p-1">
                    {(['all', 'unread'] as const).map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setNotifFilter(tab)}
                        className={`min-h-[40px] rounded-xl text-xs transition-all ${
                          notifFilter === tab
                            ? 'silver-active-surface font-bold text-[#0f172a]'
                            : 'font-semibold text-[var(--text-secondary)]'
                        }`}
                      >
                        {tab === 'all'
                          ? t(locale, `الكل (${notifications.length})`, `All (${notifications.length})`)
                          : t(locale, `غير مقروء (${unreadCount})`, `Unread (${unreadCount})`)}
                      </button>
                    ))}
                  </div>

                  {visibleNotifications.length === 0 ? (
                    <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/60 p-6 text-center text-xs text-[var(--text-secondary)]">
                      {t(
                        locale,
                        'لا توجد إشعارات غير مقروءة حالياً.',
                        'No unread notifications right now.',
                      )}
                    </div>
                  ) : (
                    <StaggerList className="space-y-3">
                      {visibleNotifications.map((n) => (
                        <StaggerItem key={n.id}>
                          <HoverLiftCard
                            className={`p-4 transition-colors ${
                              !n.isRead
                                ? 'border-[var(--accent-primary)]/45 bg-[var(--accent-primary)]/5'
                                : 'opacity-80'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2">
                                  {!n.isRead && (
                                    <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--accent-bronze)]" />
                                  )}
                                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                                    {t(locale, n.titleAr, n.titleEn)}
                                  </p>
                                </div>
                                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                                  {t(locale, n.bodyAr, n.bodyEn)}
                                </p>
                                <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-secondary)]">
                                  <span className="font-mono-num">{n.createdAtUtc}</span>
                                  {n.bookingNumber && (
                                    <span className="font-mono-num font-semibold text-[var(--accent-primary)]">
                                      · {n.bookingNumber}
                                    </span>
                                  )}
                                </div>
                              </div>
                              {!n.isRead && onMarkNotificationRead && (
                                <button
                                  type="button"
                                  onClick={() => onMarkNotificationRead(n.id)}
                                  className="btn-modern-glass min-h-[36px] shrink-0 rounded-xl px-3 py-1.5 text-[11px] font-semibold text-[var(--accent-primary)]"
                                >
                                  {t(locale, 'تمت القراءة', 'Mark read')}
                                </button>
                              )}
                            </div>
                          </HoverLiftCard>
                        </StaggerItem>
                      ))}
                    </StaggerList>
                  )}
                </div>
              )}

              {resolvedScreen === 'chat' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
                    <div className="flex items-center gap-2.5">
                      <Icon3DChat size={36} />
                      <div>
                        <h3 className="text-lg font-bold text-[var(--text-primary)]">
                          {t(locale, 'محادثة الحجز AT-2026-1039', 'Booking Chat AT-2026-1039')}
                        </h3>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {isPaidThread
                            ? t(locale, 'الحجز مدفوع ومؤكد · وسائل الاتصال متاحة', 'Booking paid & confirmed · Direct contact enabled')
                            : t(locale, 'قبل الدفع · يتم إخفاء الهواتف والروابط والبريد تلقائياً', 'Pre-payment · Phone numbers, emails & links are masked')}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsPaidThread((v) => !v)}
                      className="btn-modern-glass min-h-[38px] rounded-xl px-3 text-xs font-medium"
                    >
                      {isPaidThread
                        ? t(locale, 'محاكاة: قبل الدفع', 'Simulate: Unpaid')
                        : t(locale, 'محاكاة: بعد الدفع', 'Simulate: Paid')}
                    </button>
                  </div>

                  <div className="space-y-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 p-4">
                    {messages.map((m) => {
                      const { sanitized, masked } = maskContactDetails(m.rawBody, isPaidThread, locale);
                      return (
                        <motion.div
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          key={m.id}
                          className={`rounded-2xl border p-3.5 transition-colors ${
                            m.senderType === 'company'
                              ? 'ms-6 border-[var(--accent-primary)]/35 bg-[var(--accent-primary)]/10'
                              : 'me-6 border-[var(--border-hairline)] bg-[var(--bg-surface)]'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                            <span className="font-semibold text-[var(--text-primary)]">
                              {t(locale, m.senderNameAr, m.senderNameEn)}
                            </span>
                            <span className="font-mono-num">{m.timestampUtc}</span>
                          </div>
                          <p className="mt-1.5 text-sm text-[var(--text-primary)]">{sanitized}</p>
                          {masked && (
                            <p className="mt-1 flex items-center gap-1 text-[11px] text-[var(--accent-bronze)]">
                              <Lock className="h-3 w-3" />
                              <span>
                                {t(
                                  locale,
                                  'تم حجب وسيلة اتصال خارجية التزاماً بقواعد أثير قبل الدفع',
                                  'External contact masked prior to payment confirmation',
                                )}
                              </span>
                            </p>
                          )}
                        </motion.div>
                      );
                    })}
                  </div>

                  <form onSubmit={handleSend} className="flex gap-2">
                    <input
                      type="text"
                      value={draftMsg}
                      onChange={(e) => setDraftMsg(e.target.value)}
                      placeholder={t(
                        locale,
                        'اكتب رسالة أو جرب إدخال رقم هاتف أو بريد...',
                        'Write a message or test typing an email/phone...',
                      )}
                      className="clay-inset min-h-[44px] flex-1 rounded-2xl px-3.5 text-sm text-[var(--text-primary)]"
                    />
                    <button
                      type="submit"
                      className="btn-modern-primary flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl px-4 text-sm font-medium"
                    >
                      <Send className="h-4 w-4" />
                    </button>
                  </form>

                  <div className="flex items-center justify-between pt-2 text-xs text-[var(--text-secondary)]">
                    <button
                      type="button"
                      onClick={() =>
                        setReportNote(
                          t(locale, 'تم إرسال بلاغ الرسالة إلى فريق الدعم وحظر المراسلة الخارجية.', 'Message reported to Support & block option applied.'),
                        )
                      }
                      className="flex min-h-[40px] items-center gap-1.5 text-rose-500 hover:underline"
                    >
                      <ShieldAlert className="h-4 w-4" />
                      <span>{t(locale, 'إبلاغ وحظر', 'Report & Block')}</span>
                    </button>
                    <span className="flex items-center gap-1">
                      <MessageSquare className="h-3.5 w-3.5 text-[var(--accent-cyan)]" />
                      <span>{t(locale, 'تصفية آلية للرسائل', 'Automated content filter active')}</span>
                    </span>
                  </div>
                  {reportNote && (
                    <p className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-primary)]">
                      {reportNote}
                    </p>
                  )}
                </div>
              )}

              {resolvedScreen === 'settings' && (
                <div className="space-y-5">
                  <h3 className="text-xl font-bold text-[var(--text-primary)]">
                    {t(locale, 'الإعدادات والتفضيلات', 'Settings & Preferences')}
                  </h3>
                  <div className="divide-y divide-[var(--border-hairline)]">
                    <div className="flex items-center justify-between py-3.5">
                      <div>
                        <p className="text-sm font-medium text-[var(--text-primary)]">
                          {t(locale, 'لغة التطبيق والاتجاه', 'App Language & Direction')}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {locale === 'ar' ? 'العربية (RTL)' : 'English (LTR)'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={onToggleLocale}
                        className="btn-modern-glass min-h-[40px] rounded-xl px-4 text-xs font-medium"
                      >
                        {t(locale, 'تبديل إلى English', 'Switch to العربية')}
                      </button>
                    </div>

                    <div className="flex items-center justify-between py-3.5">
                      <div>
                        <p className="text-sm font-medium text-[var(--text-primary)]">
                          {t(locale, 'المظهر', 'Appearance')}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {theme === 'light'
                            ? t(locale, 'زجاج سائل فضي نهاري', 'Liquid Silver Glass')
                            : t(locale, 'زجاج سائل داكن ليلي', 'Liquid Obsidian Glass')}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={onToggleTheme}
                        className="btn-modern-glass min-h-[40px] rounded-xl px-4 text-xs font-medium"
                      >
                        {t(locale, 'تغيير المظهر', 'Toggle Theme')}
                      </button>
                    </div>

                    <div className="flex items-center justify-between py-3.5">
                      <div>
                        <p className="text-sm font-medium text-[var(--text-primary)]">
                          {t(locale, 'التوقيت المعتمد', 'Timezone Standard')}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)]">UTC (Coordinated Universal Time)</p>
                      </div>
                      <span className="font-mono-num text-xs text-[var(--accent-cyan)]">UTC+00:00</span>
                    </div>
                  </div>
                </div>
              )}

              {resolvedScreen === 'delete_account' && (
                <div className="space-y-5">
                  <div className="flex items-center gap-2 text-rose-500">
                    <Trash2 className="h-5 w-5" />
                    <h3 className="text-xl font-bold">
                      {t(locale, 'حذف الحساب نهائياً', 'Delete Account Permanently')}
                    </h3>
                  </div>
                  <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                    {t(
                      locale,
                      'يُشترط عدم وجود حجوزات نشطة أو مبالغ محجوزة في الضمان أو نزاعات مفتوحة. تبقى سجلات دفتر القيد المزدوج والفواتير محفوظة لأغراض التدقيق القانوني مع إخفاء الهوية الشخصية.',
                      'Account deletion requires zero active bookings, zero held escrow funds, and zero open disputes. Financial ledger records remain anonymized for statutory audit compliance.',
                    )}
                  </p>
                  {deleteStep === 'idle' ? (
                    <motion.button
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.98 }}
                      type="button"
                      onClick={() => setDeleteStep('confirmed')}
                      className="min-h-[46px] w-full rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white shadow-lg shadow-rose-600/25 hover:bg-rose-500"
                    >
                      {t(locale, 'فحص الأهلية وطلب حذف الحساب', 'Check Eligibility & Request Deletion')}
                    </motion.button>
                  ) : (
                    <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 text-sm text-[var(--text-primary)]">
                      {t(
                        locale,
                        'تنبيه: يوجد حجز نشط (AT-2026-1041) ومبلغ ضمان مجمد. يجب إكمال الحجوزات الحالية قبل تنفيذ الحذف.',
                        'Blocked: Active booking (AT-2026-1041) with held escrow funds exists. Complete active bookings before deletion.',
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </ScreenTransition>
        </main>
      </div>
    </div>
  );
};
