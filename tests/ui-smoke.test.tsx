import assert from 'node:assert/strict';
import React from 'react';
import { renderToString } from 'react-dom/server';
import App from '../src/App.tsx';
import { AdminWebConsole } from '../src/components/AdminWebConsole.tsx';
import { ArchitectureBlueprintView } from '../src/components/ArchitectureBlueprintView.tsx';
import { AuthLoginView } from '../src/components/AuthLoginView.tsx';
import { CompanyScreens } from '../src/components/CompanyScreens.tsx';
import { InfluencerScreens } from '../src/components/InfluencerScreens.tsx';
import { SharedScreens } from '../src/components/SharedScreens.tsx';
import { TopNav } from '../src/components/TopNav.tsx';
import { DEMO_ACCOUNTS } from '../src/domain/permissions.ts';
import {
  COUNTRIES,
  INFLUENCERS,
  INITIAL_BOOKINGS,
  INITIAL_CHAT_MESSAGES,
  INITIAL_DISPUTES,
  INITIAL_LEDGER,
} from '../server/initialData.ts';

// 1. Logged-out App renders unified AuthLoginView and blocks Company/Creator dashboards
const appHtml = renderToString(React.createElement(App));
assert.ok(appHtml.includes('أثير'), 'App should render Arabic brand name');
assert.ok(appHtml.includes('surface-2030'), 'App should render matte plastic surfaces');
assert.ok(appHtml.includes('تطبيق أثير الموحد'), 'Logged-out app must render unified login view');
assert.ok(!appHtml.includes('شاشات الشركة'), 'Logged-out app must not expose Company workspace');
assert.ok(!appHtml.includes('شاشات المؤثر'), 'Logged-out app must not expose Creator workspace');

// 2. AuthLoginView renders strictly the 3 accounts in EN (Company/Client, Creator, Admin Dashboard)
const authEn = renderToString(
  React.createElement(AuthLoginView, {
    locale: 'en',
    onLogin: () => {},
  }),
);
assert.ok(authEn.includes('Unified Atheer App'), 'AuthLoginView should show unified branding');
assert.ok(authEn.includes('Company / Client Account'), 'Shows Company / Client account');
assert.ok(authEn.includes('Creator Account'), 'Shows Creator account');
assert.ok(authEn.includes('Admin Dashboard'), 'Shows Admin Dashboard');
assert.ok(!authEn.includes('Talent Mgr'), 'Must not show removed Talent Mgr account');
assert.ok(!authEn.includes('Campaign Mgr'), 'Must not show removed Campaign Mgr account');

// 3. TopNav renders ONLY Creator tabs when Creator logs in (no Company or Admin tabs)
const creatorUser = DEMO_ACCOUNTS.find((a) => a.role === 'influencer')!;
const creatorNav = renderToString(
  React.createElement(TopNav, {
    locale: 'en',
    currentUser: creatorUser,
    activeSection: 'influencer',
    activeSharedScreen: 'chat',
    unreadNotificationsCount: 3,
    onSelectSection: () => {},
    onSelectSharedTab: () => {},
  }),
);
assert.ok(creatorNav.includes('Creator Studio'), 'Creator TopNav shows Creator Studio');
assert.ok(creatorNav.includes('Messages'), 'Creator TopNav shows shared Messages');
assert.ok(creatorNav.includes('>3<'), 'Creator TopNav shows unread notifications badge');
assert.ok(!creatorNav.includes('Company Hub'), 'Creator TopNav must NOT show Company Hub');
assert.ok(!creatorNav.includes('Admin Console'), 'Creator TopNav must NOT show Admin Console');
assert.ok(creatorNav.includes('clay-inset'), 'Main bar should render recessed modular keycap tray');

// 4. TopNav renders ONLY Company tabs when Company Owner logs in
const companyUser = DEMO_ACCOUNTS.find((a) => a.role === 'company_owner')!;
const companyNav = renderToString(
  React.createElement(TopNav, {
    locale: 'en',
    currentUser: companyUser,
    activeSection: 'company',
    activeSharedScreen: 'chat',
    unreadNotificationsCount: 1,
    onSelectSection: () => {},
    onSelectSharedTab: () => {},
  }),
);
assert.ok(companyNav.includes('Company Hub'), 'Company TopNav shows Company Hub');
assert.ok(!companyNav.includes('Creator Studio'), 'Company TopNav must NOT show Creator Studio');

// 5. Screen-level RBAC guards inside workspaces
const tmBlockedEarnings = renderToString(
  React.createElement(InfluencerScreens, {
    locale: 'en',
    role: 'talent_manager',
    activeScreen: 'earnings',
    influencer: INFLUENCERS[0],
    bookings: INITIAL_BOOKINGS,
    mobileViewport: true,
    onSelectScreen: () => {},
    onRespondToBooking: () => {},
    onSubmitDeliverable: () => {},
    onAddSlot: () => {},
    onAddService: () => {},
    onSubmitPhoto: () => {},
    onLinkSocialAccount: () => {},
    onSubmitLicense: () => {},
  }),
);
assert.ok(
  tmBlockedEarnings.includes('Restricted: Screen unavailable'),
  'Talent manager must be blocked from Creator Earnings screen',
);

const infHtml = renderToString(
  React.createElement(InfluencerScreens, {
    locale: 'en',
    role: 'influencer',
    activeScreen: 'earnings',
    influencer: INFLUENCERS[0],
    bookings: INITIAL_BOOKINGS,
    mobileViewport: true,
    onSelectScreen: () => {},
    onRespondToBooking: () => {},
    onSubmitDeliverable: () => {},
    onAddSlot: () => {},
    onAddService: () => {},
    onSubmitPhoto: () => {},
    onLinkSocialAccount: () => {},
    onSubmitLicense: () => {},
  }),
);
assert.ok(infHtml.includes('Net Earnings'), 'Influencer earnings screen should render');

const compCampaignBlockedCheckout = renderToString(
  React.createElement(CompanyScreens, {
    locale: 'en',
    role: 'company_campaign',
    activeScreen: 'checkout',
    influencers: INFLUENCERS,
    bookings: INITIAL_BOOKINGS,
    countries: COUNTRIES,
    favorites: ['inf-1'],
    mobileViewport: true,
    onSelectScreen: () => {},
    onToggleFavorite: () => {},
    onCreateBooking: () => {},
    onPayBooking: () => {},
    onReviewDraft: () => {},
    onConfirmComplete: () => {},
  }),
);
assert.ok(
  compCampaignBlockedCheckout.includes('Access restricted for your account role'),
  'Company campaign manager must be blocked from Checkout screen',
);

const sharedHtml = renderToString(
  React.createElement(SharedScreens, {
    locale: 'en',
    theme: 'light',
    role: 'company_owner',
    activeScreen: 'chat',
    messages: INITIAL_CHAT_MESSAGES,
    mobileViewport: true,
    onSelectScreen: () => {},
    onChangeRole: () => {},
    onToggleLocale: () => {},
    onToggleTheme: () => {},
    onSendMessage: () => {},
    onAuthComplete: () => {},
  }),
);
assert.ok(sharedHtml.includes('AT-2026-1039'), 'Shared chat screen should render');
assert.ok(!sharedHtml.includes('Account Type'), 'SharedScreens must not expose role_picker post-login');

const sharedNotifsHtml = renderToString(
  React.createElement(SharedScreens, {
    locale: 'en',
    theme: 'light',
    role: 'company_owner',
    activeScreen: 'notifications',
    messages: INITIAL_CHAT_MESSAGES,
    notifications: [
      {
        id: 'n-1',
        targetRole: 'company_owner',
        type: 'draft',
        titleAr: 'مسودة جديدة',
        titleEn: 'New Draft Uploaded',
        bodyAr: 'تفاصيل المسودة',
        bodyEn: 'Draft details ready',
        bookingNumber: 'AT-2026-1041',
        isRead: false,
        createdAtUtc: '2026-11-25 16:30 UTC',
      },
    ],
    mobileViewport: true,
    onSelectScreen: () => {},
    onChangeRole: () => {},
    onToggleLocale: () => {},
    onToggleTheme: () => {},
    onSendMessage: () => {},
    onMarkNotificationRead: () => {},
    onMarkAllNotificationsRead: () => {},
    onAuthComplete: () => {},
  }),
);
assert.ok(sharedNotifsHtml.includes('New Draft Uploaded'), 'Shared notifications screen should render live items');
assert.ok(sharedNotifsHtml.includes('Mark all read'), 'Shared notifications screen should render mark-all button');

const adminHtml = renderToString(
  React.createElement(AdminWebConsole, {
    locale: 'en',
    role: 'admin_super',
    activeScreen: 'ledger',
    influencers: INFLUENCERS,
    bookings: INITIAL_BOOKINGS,
    disputes: INITIAL_DISPUTES,
    countries: COUNTRIES,
    ledger: INITIAL_LEDGER,
    onSelectScreen: () => {},
    onApproveCreator: () => {},
    onApprovePhoto: () => {},
    onDecideDispute: () => {},
    onExecuteDisputePayout: () => {},
    onUpdateCountryFee: () => {},
  }),
);
assert.ok(adminHtml.includes('Double-Entry Ledger'), 'Admin ledger screen should render');

const bpHtml = renderToString(
  React.createElement(ArchitectureBlueprintView, { locale: 'en' }),
);
assert.ok(bpHtml.includes('PostgreSQL 16'), 'Blueprint screen should render');

console.log('ALL_UI_SMOKE_TESTS_PASSED (10 render & RBAC checks)');
