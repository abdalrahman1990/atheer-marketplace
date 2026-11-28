import { useCallback, useEffect, useState } from 'react';
import { ApiError, apiClient, type BootstrapPayload } from './api/client';
import { AdminWebConsole } from './components/AdminWebConsole';
import { ArchitectureBlueprintView } from './components/ArchitectureBlueprintView';
import { AuthLoginView, type LoginSubmission } from './components/AuthLoginView';
import { CompanyScreens } from './components/CompanyScreens';
import { FloatingActionDock } from './components/FloatingActionDock';
import { InfluencerScreens } from './components/InfluencerScreens';
import { SharedScreens } from './components/SharedScreens';
import { TopNav } from './components/TopNav';
import { WorkspaceToolbar } from './components/WorkspaceToolbar';
import {
  canAccessWorkspace,
  getAllowedAdminScreens,
  getAllowedCompanyScreens,
  getAllowedInfluencerScreens,
  getPrimaryWorkspaceForRole,
  type AuthUserSession,
} from './domain/permissions';
import { t } from './i18n/strings';
import type {
  AdminScreenId,
  BookingRecord,
  ChatMessage,
  CompanyScreenId,
  CountryRule,
  DisputeRecord,
  InfluencerListing,
  InfluencerScreenId,
  LedgerEntryRow,
  Locale,
  NotificationRecord,
  SharedScreenId,
  SocialPlatform,
  ThemeMode,
  UserRole,
  WorkspaceSection,
} from './types/miqad';

export default function App() {
  const [locale, setLocale] = useState<Locale>('ar');
  const [theme, setTheme] = useState<ThemeMode>('light');
  const [currentUser, setCurrentUser] = useState<AuthUserSession | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<WorkspaceSection>('company');
  const [mobileViewport, setMobileViewport] = useState<boolean>(false);

  const [companyScreen, setCompanyScreen] = useState<CompanyScreenId>('home');
  const [influencerScreen, setInfluencerScreen] = useState<InfluencerScreenId>('earnings');
  const [sharedScreen, setSharedScreen] = useState<SharedScreenId>('chat');
  const [adminScreen, setAdminScreen] = useState<AdminScreenId>('verification');

  const [influencers, setInfluencers] = useState<InfluencerListing[]>([]);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [favorites, setFavorites] = useState<string[]>(['inf-1', 'inf-3']);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isThreadPaid, setIsThreadPaid] = useState<boolean>(false);
  const [disputes, setDisputes] = useState<DisputeRecord[]>([]);
  const [countries, setCountries] = useState<CountryRule[]>([]);
  const [ledger, setLedger] = useState<LedgerEntryRow[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);

  const [authError, setAuthError] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<{
    kind: 'error' | 'info';
    text: string;
  } | null>(null);

  const applyBootstrap = useCallback((payload: BootstrapPayload) => {
    setCountries(payload.countries);
    setInfluencers(payload.influencers);
    setBookings(payload.bookings);
    setMessages(payload.messages);
    setIsThreadPaid(payload.isThreadPaid);
    setDisputes(payload.disputes);
    setLedger(payload.ledger);
    setNotifications(payload.notifications);
    setUnreadCount(payload.unreadCount);
  }, []);

  const reportError = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError) {
        setActionFeedback({
          kind: 'error',
          text: locale === 'ar' ? err.errorAr : err.errorEn,
        });
      } else {
        setActionFeedback({
          kind: 'error',
          text: t(locale, 'تعذر الاتصال بالخادم، يرجى المحاولة مجدداً.', 'Server request failed. Please try again.'),
        });
      }
    },
    [locale],
  );

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
  }, [locale]);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    if (!authToken) return;
    const timer = window.setInterval(() => {
      apiClient
        .fetchNotifications(authToken)
        .then((res) => {
          setNotifications(res.notifications);
          setUnreadCount(res.unreadCount);
        })
        .catch(() => {});
    }, 15000);
    return () => window.clearInterval(timer);
  }, [authToken]);

  const handleLogin = async (submission: LoginSubmission) => {
    setAuthError(null);
    setActionFeedback(null);
    try {
      const res = await apiClient.login({
        ...submission,
        locale,
      });
      setAuthToken(res.token);
      setCurrentUser(res.user);
      applyBootstrap(res.bootstrap);

      const primary = getPrimaryWorkspaceForRole(res.user.role);
      setActiveSection(primary);
      const allowedCompany = getAllowedCompanyScreens(res.user.role);
      if (allowedCompany.length > 0) setCompanyScreen(allowedCompany[0]);
      const allowedInfluencer = getAllowedInfluencerScreens(res.user.role);
      if (allowedInfluencer.length > 0) setInfluencerScreen(allowedInfluencer[0]);
      const allowedAdmin = getAllowedAdminScreens(res.user.role);
      if (allowedAdmin.length > 0) setAdminScreen(allowedAdmin[0]);
      setSharedScreen('chat');
    } catch (err) {
      if (err instanceof ApiError) {
        setAuthError(locale === 'ar' ? err.errorAr : err.errorEn);
      } else {
        setAuthError(t(locale, 'تعذر تسجيل الدخول في الخادم.', 'Unable to sign in.'));
      }
    }
  };

  const handleSignOut = () => {
    setCurrentUser(null);
    setAuthToken(null);
    setInfluencers([]);
    setBookings([]);
    setMessages([]);
    setIsThreadPaid(false);
    setDisputes([]);
    setCountries([]);
    setLedger([]);
    setNotifications([]);
    setUnreadCount(0);
    setActionFeedback(null);
    setAuthError(null);
    setActiveSection('company');
  };

  const handleSelectSection = (nextSection: WorkspaceSection) => {
    if (nextSection === 'blueprint') {
      setActiveSection('blueprint');
      return;
    }
    if (!currentUser) return;
    if (!canAccessWorkspace(currentUser.role, nextSection)) {
      setActiveSection(getPrimaryWorkspaceForRole(currentUser.role));
      return;
    }
    setActiveSection(nextSection);
  };

  const handleSelectSharedTab = (screen: SharedScreenId) => {
    if (!currentUser) return;
    setSharedScreen(screen);
    setActiveSection('shared');
    if (screen === 'notifications' && authToken) {
      apiClient
        .fetchNotifications(authToken)
        .then((res) => {
          setNotifications(res.notifications);
          setUnreadCount(res.unreadCount);
        })
        .catch(() => {});
    }
  };

  const handleToggleFavorite = (infId: string) => {
    setFavorites((prev) =>
      prev.includes(infId) ? prev.filter((id) => id !== infId) : [...prev, infId],
    );
  };

  const runMutation = async (
    fn: (token: string) => Promise<{ bootstrap: BootstrapPayload }>,
    after?: () => void,
  ) => {
    if (!authToken) return;
    setActionFeedback(null);
    try {
      const res = await fn(authToken);
      applyBootstrap(res.bootstrap);
      after?.();
    } catch (err) {
      reportError(err);
    }
  };

  const handleCreateBooking = (params: {
    influencer: InfluencerListing;
    serviceId: string;
    slotId: string;
    targetCountryCode: string;
    briefText: string;
  }) => {
    void runMutation(
      (token) =>
        apiClient.createBooking(token, {
          influencerId: params.influencer.id,
          serviceId: params.serviceId,
          slotId: params.slotId,
          targetCountryCode: params.targetCountryCode,
          briefText: params.briefText,
        }),
      () => setCompanyScreen('bookings'),
    );
  };

  const handlePayBooking = (bookingId: string) => {
    void runMutation(
      (token) => apiClient.payBooking(token, bookingId),
      () => setCompanyScreen('bookings'),
    );
  };

  const handleReviewDraft = (bookingId: string, action: 'approve' | 'revise') => {
    void runMutation((token) => apiClient.reviewDraft(token, bookingId, action));
  };

  const handleConfirmComplete = (bookingId: string) => {
    void runMutation((token) => apiClient.completeBooking(token, bookingId));
  };

  const handleRespondToBooking = (
    bookingId: string,
    decision: 'accept' | 'counter' | 'decline',
  ) => {
    void runMutation((token) => apiClient.respondBooking(token, bookingId, decision));
  };

  const handleSubmitDeliverable = (
    bookingId: string,
    type: 'draft' | 'proof',
    payload: string,
  ) => {
    void runMutation((token) => apiClient.submitDeliverable(token, bookingId, type, payload));
  };

  const handleAddSlot = (dateUtc: string, windowUtc: string, capacity: number) => {
    void runMutation((token) => apiClient.addSlot(token, { dateUtc, windowUtc, capacity }));
  };

  const handleAddService = (
    titleAr: string,
    titleEn: string,
    priceUsd: number,
    requiresDraft: boolean,
  ) => {
    void runMutation((token) =>
      apiClient.addService(token, { titleAr, titleEn, priceUsd, requiresDraft }),
    );
  };

  const handleSubmitPhoto = () => {
    void runMutation((token) => apiClient.submitPhoto(token));
  };

  const handleLinkSocialAccount = (
    platform: SocialPlatform,
    handle: string,
    followers: number,
  ) => {
    void runMutation((token) =>
      apiClient.linkSocialAccount(token, { platform, handle, followers }),
    );
  };

  const handleSubmitLicense = (countryCode: string, licenseNumber: string) => {
    void runMutation((token) => apiClient.submitLicense(token, { countryCode, licenseNumber }));
  };

  const handleApproveCreator = (influencerId: string) => {
    void runMutation((token) => apiClient.approveCreator(token, influencerId));
  };

  const handleApprovePhoto = (_influencerId: string, photoId: string) => {
    void runMutation((token) => apiClient.approvePhoto(token, photoId));
  };

  const handleSendMessage = (rawBody: string) => {
    void runMutation((token) => apiClient.sendMessage(token, rawBody, locale));
  };

  const handleMarkNotificationRead = (id: string) => {
    if (!authToken) return;
    apiClient
      .markNotificationRead(authToken, id)
      .then((res) => {
        setNotifications(res.notifications);
        setUnreadCount(res.unreadCount);
      })
      .catch(reportError);
  };

  const handleMarkAllNotificationsRead = () => {
    if (!authToken) return;
    apiClient
      .markAllNotificationsRead(authToken)
      .then((res) => {
        setNotifications(res.notifications);
        setUnreadCount(res.unreadCount);
      })
      .catch(reportError);
  };

  const creatorListing: InfluencerListing = influencers[0];

  return (
    <div className="ambient-backdrop-2030 min-h-screen bg-[var(--bg-canvas)] pb-24 text-[var(--text-primary)]">
      <TopNav
        locale={locale}
        currentUser={currentUser}
        activeSection={activeSection}
        activeSharedScreen={sharedScreen}
        unreadNotificationsCount={unreadCount}
        onSelectSection={handleSelectSection}
        onSelectSharedTab={handleSelectSharedTab}
      />
      <WorkspaceToolbar
        locale={locale}
        theme={theme}
        currentUser={currentUser}
        activeSection={activeSection}
        mobileViewport={mobileViewport}
        unreadNotificationsCount={unreadCount}
        onToggleLocale={() => setLocale((l) => (l === 'ar' ? 'en' : 'ar'))}
        onToggleTheme={() => setTheme((th) => (th === 'light' ? 'dark' : 'light'))}
        onToggleMobileViewport={() => setMobileViewport((v) => !v)}
        onSignOut={handleSignOut}
        onSelectSection={handleSelectSection}
        onSelectSharedTab={handleSelectSharedTab}
      />

      {actionFeedback && (
        <div className="mx-auto mt-3 max-w-7xl px-4 sm:px-6">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-rose-500/40 bg-rose-500/12 px-4 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300">
            <span>{actionFeedback.text}</span>
            <button
              type="button"
              onClick={() => setActionFeedback(null)}
              className="rounded-lg px-2 py-0.5 text-[11px] font-bold hover:bg-rose-500/15"
            >
              {t(locale, 'إغلاق', 'Dismiss')}
            </button>
          </div>
        </div>
      )}

      {activeSection === 'blueprint' ? (
        <ArchitectureBlueprintView locale={locale} />
      ) : !currentUser ? (
        <AuthLoginView locale={locale} onLogin={handleLogin} externalError={authError} />
      ) : (
        <>
          {activeSection === 'company' && canAccessWorkspace(currentUser.role, 'company') && (
            <CompanyScreens
              locale={locale}
              role={currentUser.role}
              activeScreen={companyScreen}
              influencers={influencers}
              bookings={bookings}
              countries={countries}
              favorites={favorites}
              mobileViewport={mobileViewport}
              onSelectScreen={setCompanyScreen}
              onToggleFavorite={handleToggleFavorite}
              onCreateBooking={handleCreateBooking}
              onPayBooking={handlePayBooking}
              onReviewDraft={handleReviewDraft}
              onConfirmComplete={handleConfirmComplete}
            />
          )}

          {activeSection === 'influencer' && canAccessWorkspace(currentUser.role, 'influencer') && (
            <InfluencerScreens
              locale={locale}
              role={currentUser.role}
              activeScreen={influencerScreen}
              influencer={creatorListing}
              bookings={bookings}
              mobileViewport={mobileViewport}
              onSelectScreen={setInfluencerScreen}
              onRespondToBooking={handleRespondToBooking}
              onSubmitDeliverable={handleSubmitDeliverable}
              onAddSlot={handleAddSlot}
              onAddService={handleAddService}
              onSubmitPhoto={handleSubmitPhoto}
              onLinkSocialAccount={handleLinkSocialAccount}
              onSubmitLicense={handleSubmitLicense}
            />
          )}

          {activeSection === 'shared' && (
            <SharedScreens
              locale={locale}
              theme={theme}
              role={currentUser.role}
              activeScreen={sharedScreen}
              messages={messages}
              notifications={notifications}
              isThreadPaidFromServer={isThreadPaid}
              mobileViewport={mobileViewport}
              onSelectScreen={setSharedScreen}
              onChangeRole={(nextRole: UserRole) =>
                void handleLogin({ mode: 'demo', role: nextRole })
              }
              onToggleLocale={() => setLocale((l) => (l === 'ar' ? 'en' : 'ar'))}
              onToggleTheme={() => setTheme((th) => (th === 'light' ? 'dark' : 'light'))}
              onSendMessage={handleSendMessage}
              onMarkNotificationRead={handleMarkNotificationRead}
              onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
              onAuthComplete={() => {}}
            />
          )}

          {activeSection === 'admin' && canAccessWorkspace(currentUser.role, 'admin') && (
            <AdminWebConsole
              locale={locale}
              role={currentUser.role}
              activeScreen={adminScreen}
              influencers={influencers}
              bookings={bookings}
              disputes={disputes}
              countries={countries}
              ledger={ledger}
              onSelectScreen={setAdminScreen}
              onApproveCreator={handleApproveCreator}
              onApprovePhoto={handleApprovePhoto}
              onDecideDispute={(id, outcome) =>
                void runMutation((token) => apiClient.decideDispute(token, id, outcome))
              }
              onExecuteDisputePayout={(id) =>
                void runMutation((token) => apiClient.executeDisputePayout(token, id))
              }
              onUpdateCountryFee={(code, commissionBps, buyerFeeBps) =>
                void runMutation((token) =>
                  apiClient.updateCountryFee(token, code, commissionBps, buyerFeeBps),
                )
              }
            />
          )}
        </>
      )}

      <FloatingActionDock
        locale={locale}
        currentUser={currentUser}
        activeSection={activeSection}
        unreadNotificationsCount={unreadCount}
        onSelectSection={handleSelectSection}
        onSelectSharedTab={handleSelectSharedTab}
      />
    </div>
  );
}
