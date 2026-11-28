import type { AuthUserSession } from '../domain/permissions';
import type {
  BookingRecord,
  ChatMessage,
  CountryRule,
  DisputeRecord,
  InfluencerListing,
  LedgerEntryRow,
  Locale,
  NotificationRecord,
  SocialPlatform,
  UserRole,
} from '../types/miqad';

export interface BootstrapPayload {
  countries: CountryRule[];
  influencers: InfluencerListing[];
  bookings: BookingRecord[];
  messages: ChatMessage[];
  isThreadPaid: boolean;
  disputes: DisputeRecord[];
  ledger: LedgerEntryRow[];
  notifications: NotificationRecord[];
  unreadCount: number;
}

export interface LoginResponse {
  token: string;
  user: AuthUserSession;
  bootstrap: BootstrapPayload;
}

export class ApiError extends Error {
  status: number;
  errorAr: string;
  errorEn: string;

  constructor(status: number, errorAr: string, errorEn: string) {
    super(errorEn);
    this.status = status;
    this.errorAr = errorAr;
    this.errorEn = errorEn;
  }
}

async function requestJson<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
    token?: string | null;
    body?: unknown;
  } = {},
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const res = await fetch(path, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    throw new ApiError(
      res.status,
      typeof data.errorAr === 'string' ? data.errorAr : 'حدث خطأ أثناء تنفيذ الطلب.',
      typeof data.errorEn === 'string' ? data.errorEn : 'Request failed.',
    );
  }

  return data as T;
}

export const apiClient = {
  login(params: {
    mode: 'password' | 'demo';
    email?: string;
    password?: string;
    role?: UserRole;
    locale: Locale;
  }): Promise<LoginResponse> {
    return requestJson<LoginResponse>('/api/auth/login', {
      method: 'POST',
      body: params,
    });
  },

  fetchBootstrap(token: string, locale: Locale): Promise<BootstrapPayload> {
    return requestJson<BootstrapPayload>(`/api/bootstrap?locale=${locale}`, { token });
  },

  createBooking(
    token: string,
    payload: {
      influencerId: string;
      serviceId: string;
      slotId: string;
      targetCountryCode: string;
      briefText: string;
    },
  ): Promise<{ booking: BookingRecord; bootstrap: BootstrapPayload }> {
    return requestJson('/api/bookings', { method: 'POST', token, body: payload });
  },

  respondBooking(
    token: string,
    bookingId: string,
    decision: 'accept' | 'counter' | 'decline',
  ): Promise<{ bootstrap: BootstrapPayload }> {
    return requestJson(`/api/bookings/${encodeURIComponent(bookingId)}/respond`, {
      method: 'POST',
      token,
      body: { decision },
    });
  },

  payBooking(token: string, bookingId: string): Promise<{ bootstrap: BootstrapPayload }> {
    return requestJson(`/api/bookings/${encodeURIComponent(bookingId)}/pay`, {
      method: 'POST',
      token,
    });
  },

  submitDeliverable(
    token: string,
    bookingId: string,
    type: 'draft' | 'proof',
    payload: string,
  ): Promise<{ bootstrap: BootstrapPayload }> {
    return requestJson(`/api/bookings/${encodeURIComponent(bookingId)}/deliverable`, {
      method: 'POST',
      token,
      body: { type, payload },
    });
  },

  reviewDraft(
    token: string,
    bookingId: string,
    action: 'approve' | 'revise',
  ): Promise<{ bootstrap: BootstrapPayload }> {
    return requestJson(`/api/bookings/${encodeURIComponent(bookingId)}/review-draft`, {
      method: 'POST',
      token,
      body: { action },
    });
  },

  completeBooking(token: string, bookingId: string): Promise<{ bootstrap: BootstrapPayload }> {
    return requestJson(`/api/bookings/${encodeURIComponent(bookingId)}/complete`, {
      method: 'POST',
      token,
    });
  },

  addSlot(
    token: string,
    payload: { dateUtc: string; windowUtc: string; capacity: number },
  ): Promise<{ bootstrap: BootstrapPayload }> {
    return requestJson('/api/influencer/slots', { method: 'POST', token, body: payload });
  },

  addService(
    token: string,
    payload: { titleAr: string; titleEn: string; priceUsd: number; requiresDraft: boolean },
  ): Promise<{ bootstrap: BootstrapPayload }> {
    return requestJson('/api/influencer/services', { method: 'POST', token, body: payload });
  },

  submitPhoto(token: string): Promise<{ bootstrap: BootstrapPayload }> {
    return requestJson('/api/influencer/photos', { method: 'POST', token });
  },

  linkSocialAccount(
    token: string,
    payload: { platform: SocialPlatform; handle: string; followers: number },
  ): Promise<{ bootstrap: BootstrapPayload }> {
    return requestJson('/api/influencer/accounts', { method: 'POST', token, body: payload });
  },

  submitLicense(
    token: string,
    payload: { countryCode: string; licenseNumber: string },
  ): Promise<{ bootstrap: BootstrapPayload }> {
    return requestJson('/api/influencer/licenses', { method: 'POST', token, body: payload });
  },

  sendMessage(
    token: string,
    rawBody: string,
    locale: Locale,
  ): Promise<{ bootstrap: BootstrapPayload }> {
    return requestJson('/api/messages', { method: 'POST', token, body: { rawBody, locale } });
  },

  fetchNotifications(
    token: string,
  ): Promise<{ notifications: NotificationRecord[]; unreadCount: number }> {
    return requestJson('/api/notifications', { token });
  },

  markNotificationRead(
    token: string,
    id: string,
  ): Promise<{ notifications: NotificationRecord[]; unreadCount: number }> {
    return requestJson(`/api/notifications/${encodeURIComponent(id)}/read`, {
      method: 'POST',
      token,
    });
  },

  markAllNotificationsRead(
    token: string,
  ): Promise<{ notifications: NotificationRecord[]; unreadCount: number }> {
    return requestJson('/api/notifications/read-all', { method: 'POST', token });
  },

  approveCreator(token: string, influencerId: string): Promise<{ bootstrap: BootstrapPayload }> {
    return requestJson(`/api/admin/creators/${encodeURIComponent(influencerId)}/approve`, {
      method: 'POST',
      token,
    });
  },

  approvePhoto(token: string, photoId: string): Promise<{ bootstrap: BootstrapPayload }> {
    return requestJson(`/api/admin/photos/${encodeURIComponent(photoId)}/approve`, {
      method: 'POST',
      token,
    });
  },

  decideDispute(
    token: string,
    disputeId: string,
    outcome: string,
  ): Promise<{ bootstrap: BootstrapPayload }> {
    return requestJson(`/api/admin/disputes/${encodeURIComponent(disputeId)}/decide`, {
      method: 'POST',
      token,
      body: { outcome },
    });
  },

  executeDisputePayout(
    token: string,
    disputeId: string,
  ): Promise<{ bootstrap: BootstrapPayload }> {
    return requestJson(`/api/admin/disputes/${encodeURIComponent(disputeId)}/execute-payout`, {
      method: 'POST',
      token,
    });
  },

  updateCountryFee(
    token: string,
    code: string,
    commissionBps: number,
    buyerFeeBps: number,
  ): Promise<{ bootstrap: BootstrapPayload }> {
    return requestJson(`/api/admin/countries/${encodeURIComponent(code)}`, {
      method: 'PATCH',
      token,
      body: { commissionBps, buyerFeeBps },
    });
  },
};
