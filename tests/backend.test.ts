import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { createServerApp } from '../server/app.ts';
import { createDatabase, DEFAULT_DEMO_PASSWORD } from '../server/db.ts';
import type { BootstrapPayload, LoginResponse } from '../src/api/client.ts';
import type { NotificationRecord, UserRole } from '../src/types/miqad.ts';

async function runTests() {
  const db = createDatabase(':memory:');
  const app = createServerApp(db);

  const server = await new Promise<import('node:http').Server>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });

  const { port } = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${port}`;

  async function api<T = unknown>(
    path: string,
    opts: { method?: string; token?: string; body?: unknown } = {},
  ): Promise<{ status: number; data: T }> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (opts.token) headers.Authorization = `Bearer ${opts.token}`;
    const res = await fetch(`${baseUrl}${path}`, {
      method: opts.method ?? 'GET',
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
    const data = (await res.json()) as T;
    return { status: res.status, data };
  }

  async function loginDemo(role: UserRole): Promise<LoginResponse> {
    const { status, data } = await api<LoginResponse>('/api/auth/login', {
      method: 'POST',
      body: { mode: 'demo', role, locale: 'en' },
    });
    assert.equal(status, 200, `Demo login for ${role} should succeed`);
    return data;
  }

  try {
    // 1. Health & strictly 3 seeded accounts + unauthenticated protection
    const health = await api<{ ok: boolean; database: string; usersSeeded: number }>('/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.data.ok, true);
    assert.equal(health.data.database, 'sqlite');
    assert.equal(health.data.usersSeeded, 3, 'Strictly 3 accounts seeded (Company/Client, Creator, Admin)');

    const unauthBootstrap = await api('/api/bootstrap');
    assert.equal(unauthBootstrap.status, 401);

    const unauthNotifs = await api('/api/notifications');
    assert.equal(unauthNotifs.status, 401);

    // 2. Password authentication (wrong password rejected, real scrypt password accepted)
    const badLogin = await api('/api/auth/login', {
      method: 'POST',
      body: { mode: 'password', email: 'ahmad@maisonlumiere.com', password: 'wrong-password' },
    });
    assert.equal(badLogin.status, 401);

    const companySession = await api<LoginResponse>('/api/auth/login', {
      method: 'POST',
      body: {
        mode: 'password',
        email: 'ahmad@maisonlumiere.com',
        password: DEFAULT_DEMO_PASSWORD,
        locale: 'en',
      },
    });
    assert.equal(companySession.status, 200);
    assert.equal(companySession.data.user.role, 'company_owner');
    assert.ok(companySession.data.token.length > 20);

    const creatorSession = await loginDemo('influencer');
    const adminSession = await loginDemo('admin_super');

    // 3. Server-side RBAC enforcement across the 3 accounts
    const creatorCreateBooking = await api('/api/bookings', {
      method: 'POST',
      token: creatorSession.token,
      body: {
        influencerId: 'inf-1',
        serviceId: 'srv-1',
        slotId: 'slot-2',
        targetCountryCode: 'SA',
        briefText: 'Unauthorized booking attempt by creator',
      },
    });
    assert.equal(creatorCreateBooking.status, 403, 'Creator cannot create company booking');

    const companyRespondBooking = await api('/api/bookings/bk-102/respond', {
      method: 'POST',
      token: companySession.data.token,
      body: { decision: 'accept' },
    });
    assert.equal(companyRespondBooking.status, 403, 'Company cannot respond on behalf of creator');

    const companyUpdateFee = await api('/api/admin/countries/SA', {
      method: 'PATCH',
      token: companySession.data.token,
      body: { commissionBps: 1400, buyerFeeBps: 400 },
    });
    assert.equal(companyUpdateFee.status, 403, 'Company cannot alter admin country fees');

    const creatorApproveProfile = await api('/api/admin/creators/inf-4/approve', {
      method: 'POST',
      token: creatorSession.token,
    });
    assert.equal(creatorApproveProfile.status, 403, 'Creator cannot approve profiles');

    // 4. Country license enforcement & atomic slot reservation (double-booking prevention)
    const missingLicenseBooking = await api('/api/bookings', {
      method: 'POST',
      token: companySession.data.token,
      body: {
        influencerId: 'inf-2',
        serviceId: 'srv-3',
        slotId: 'slot-4',
        targetCountryCode: 'SA',
        briefText: 'Attempting SA campaign without SA ad license',
      },
    });
    assert.equal(missingLicenseBooking.status, 400, 'Must block booking when country license is missing');

    const createdBookingRes = await api<{
      booking: { id: string; bookingNumber: string; status: string };
      bootstrap: BootstrapPayload;
    }>('/api/bookings', {
      method: 'POST',
      token: companySession.data.token,
      body: {
        influencerId: 'inf-1',
        serviceId: 'srv-1',
        slotId: 'slot-2',
        targetCountryCode: 'SA',
        briefText: 'Launch Riyadh winter boutique reel with official disclosure.',
      },
    });
    assert.equal(createdBookingRes.status, 201);
    const newBooking = createdBookingRes.data.booking;
    assert.equal(newBooking.status, 'requested');

    const doubleBookingRes = await api('/api/bookings', {
      method: 'POST',
      token: companySession.data.token,
      body: {
        influencerId: 'inf-1',
        serviceId: 'srv-1',
        slotId: 'slot-2',
        targetCountryCode: 'SA',
        briefText: 'Concurrent booking on capacity-1 slot-2',
      },
    });
    assert.equal(doubleBookingRes.status, 409, 'Slot capacity=1 must reject second booking');

    // 5. Event-driven notification delivered to creator on new booking
    const creatorNotifsAfterBook = await api<{
      notifications: NotificationRecord[];
      unreadCount: number;
    }>('/api/notifications', { token: creatorSession.token });
    assert.equal(creatorNotifsAfterBook.status, 200);
    const bookingNotif = creatorNotifsAfterBook.data.notifications.find(
      (n) => n.bookingNumber === newBooking.bookingNumber,
    );
    assert.ok(bookingNotif, 'Creator must receive notification for new booking request');
    assert.equal(bookingNotif!.isRead, false);

    // 6. Full workflow across the 3 accounts: Creator Accept -> Company Pay -> Creator Draft -> Company Approve -> Creator Publish -> Company Complete
    const acceptRes = await api(`/api/bookings/${newBooking.id}/respond`, {
      method: 'POST',
      token: creatorSession.token,
      body: { decision: 'accept' },
    });
    assert.equal(acceptRes.status, 200);

    const payRes = await api<{ bootstrap: BootstrapPayload }>(`/api/bookings/${newBooking.id}/pay`, {
      method: 'POST',
      token: companySession.data.token,
    });
    assert.equal(payRes.status, 200);

    const badProofBeforeApprove = await api(`/api/bookings/${newBooking.id}/deliverable`, {
      method: 'POST',
      token: creatorSession.token,
      body: { type: 'proof', payload: 'javascript:alert(1)' },
    });
    assert.equal(badProofBeforeApprove.status, 400, 'Reject non-http proof URL');

    const draftRes = await api(`/api/bookings/${newBooking.id}/deliverable`, {
      method: 'POST',
      token: creatorSession.token,
      body: { type: 'draft', payload: 'Draft v1 ready with #ad disclosure' },
    });
    assert.equal(draftRes.status, 200);

    const approveDraftRes = await api(`/api/bookings/${newBooking.id}/review-draft`, {
      method: 'POST',
      token: companySession.data.token,
      body: { action: 'approve' },
    });
    assert.equal(approveDraftRes.status, 200);

    const publishRes = await api(`/api/bookings/${newBooking.id}/deliverable`, {
      method: 'POST',
      token: creatorSession.token,
      body: { type: 'proof', payload: 'https://social.example/layan/winter-ad' },
    });
    assert.equal(publishRes.status, 200);

    const completeRes = await api(`/api/bookings/${newBooking.id}/complete`, {
      method: 'POST',
      token: companySession.data.token,
    });
    assert.equal(completeRes.status, 200);

    const adminBoot = await api<BootstrapPayload>('/api/bootstrap', {
      token: adminSession.token,
    });
    const allBookingLedger = adminBoot.data.ledger.filter(
      (l) => l.bookingNumber === newBooking.bookingNumber,
    );
    assert.equal(allBookingLedger.length, 5, 'Pay (2) + Complete (3) ledger rows posted');
    const totalDebit = allBookingLedger
      .filter((e) => e.direction === 'debit')
      .reduce((s, e) => s + e.amountMinor, 0);
    const totalCredit = allBookingLedger
      .filter((e) => e.direction === 'credit')
      .reduce((s, e) => s + e.amountMinor, 0);
    assert.equal(totalDebit, totalCredit, 'Complete booking double-entry ledger must balance');

    // 7. Server-side chat masking before payment + message notification
    const msgRes = await api<{ bootstrap: BootstrapPayload }>('/api/messages', {
      method: 'POST',
      token: companySession.data.token,
      body: { rawBody: 'Reach us at brand@maison.com or +966 55 123 4567', locale: 'en' },
    });
    assert.equal(msgRes.status, 201);
    const lastMsg = msgRes.data.bootstrap.messages[msgRes.data.bootstrap.messages.length - 1];
    assert.ok(
      lastMsg.rawBody.includes('[contact hidden until paid]'),
      'Pre-payment messages must be masked server-side',
    );

    // 8. Notification mark read & mark all read
    const notifMarkOne = await api<{ notifications: NotificationRecord[]; unreadCount: number }>(
      `/api/notifications/${bookingNotif!.id}/read`,
      { method: 'POST', token: creatorSession.token },
    );
    assert.equal(notifMarkOne.status, 200);
    assert.equal(
      notifMarkOne.data.notifications.find((n) => n.id === bookingNotif!.id)?.isRead,
      true,
    );

    const notifMarkAll = await api<{ notifications: NotificationRecord[]; unreadCount: number }>(
      '/api/notifications/read-all',
      { method: 'POST', token: creatorSession.token },
    );
    assert.equal(notifMarkAll.status, 200);
    assert.equal(notifMarkAll.data.unreadCount, 0);

    // 9. Admin Dashboard actions: approve creator, execute dispute payout, update country fee
    const approveCreator = await api<{ bootstrap: BootstrapPayload }>(
      '/api/admin/creators/inf-4/approve',
      { method: 'POST', token: adminSession.token },
    );
    assert.equal(approveCreator.status, 200);
    assert.equal(
      approveCreator.data.bootstrap.influencers.find((i) => i.id === 'inf-4')?.profileStatus,
      'approved',
    );

    const execDispute = await api<{ bootstrap: BootstrapPayload }>(
      '/api/admin/disputes/dsp-1/execute-payout',
      { method: 'POST', token: adminSession.token },
    );
    assert.equal(execDispute.status, 200);
    assert.ok(
      execDispute.data.bootstrap.disputes.find((d) => d.id === 'dsp-1')?.payoutExecutedByFinance,
    );

    const updateFee = await api<{ bootstrap: BootstrapPayload }>('/api/admin/countries/SA', {
      method: 'PATCH',
      token: adminSession.token,
      body: { commissionBps: 1400, buyerFeeBps: 450 },
    });
    assert.equal(updateFee.status, 200);
    const saCountry = updateFee.data.bootstrap.countries.find((c) => c.code === 'SA');
    assert.equal(saCountry?.commissionBps, 1400);
    assert.equal(saCountry?.buyerFeeBps, 450);

    console.log(
      'ALL_BACKEND_AND_DATABASE_TESTS_PASSED (3-account auth, sqlite persistence, atomic slots, RBAC, ledger, masking, notifications)',
    );
  } finally {
    server.close();
    db.close();
  }
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
