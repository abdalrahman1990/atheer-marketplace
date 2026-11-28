export type Locale = 'ar' | 'en';
export type ThemeMode = 'light' | 'dark';

export type WorkspaceSection = 'company' | 'influencer' | 'admin' | 'shared' | 'blueprint';

export type UserRole =
  | 'company_owner'
  | 'company_campaign'
  | 'company_finance'
  | 'influencer'
  | 'talent_manager'
  | 'admin_support'
  | 'admin_finance'
  | 'admin_super';

export type BookingStatus =
  | 'requested'
  | 'countered'
  | 'awaiting_payment'
  | 'confirmed'
  | 'draft_submitted'
  | 'revision_requested'
  | 'approved'
  | 'published'
  | 'completed'
  | 'disputed'
  | 'declined'
  | 'expired'
  | 'cancelled';

export type SocialPlatform = 'instagram' | 'tiktok' | 'snapchat' | 'youtube' | 'x';

export type CompanyScreenId =
  | 'home'
  | 'search'
  | 'profile'
  | 'favorites'
  | 'calendar_brief'
  | 'checkout'
  | 'bookings'
  | 'draft_review'
  | 'invoices'
  | 'team';

export type InfluencerScreenId =
  | 'earnings'
  | 'profile_photos'
  | 'accounts'
  | 'verification'
  | 'services'
  | 'calendar'
  | 'requests'
  | 'deliverables'
  | 'payout_account';

export type SharedScreenId =
  | 'auth'
  | 'role_picker'
  | 'notifications'
  | 'chat'
  | 'settings'
  | 'delete_account';

export type AdminScreenId =
  | 'verification'
  | 'bookings'
  | 'disputes'
  | 'finance'
  | 'commissions'
  | 'reports'
  | 'ledger';

export interface CountryRule {
  code: string;
  nameAr: string;
  nameEn: string;
  currency: string;
  adLicenseRequired: boolean;
  escrowHoldDays: number;
  commissionBps: number;
  buyerFeeBps: number;
  providerKey: string;
  isActive: boolean;
}

export interface InfluencerService {
  id: string;
  titleAr: string;
  titleEn: string;
  platform: SocialPlatform;
  adFormatAr: string;
  adFormatEn: string;
  priceMinor: number;
  revisionsIncluded: number;
  requiresDraft: boolean;
  retentionHours: number;
}

export interface CalendarSlot {
  id: string;
  dateUtc: string;
  windowUtc: string;
  capacity: number;
  bookedCount: number;
}

export interface SocialAccountLink {
  id: string;
  platform: SocialPlatform;
  handle: string;
  followers: number;
  verified: boolean;
}

export interface InfluencerListing {
  id: string;
  nameAr: string;
  nameEn: string;
  countryCode: string;
  cityAr: string;
  cityEn: string;
  languages: ('ar' | 'en')[];
  categoryAr: string;
  categoryEn: string;
  followersTotal: number;
  rating: string;
  profileStatus: 'pending' | 'approved' | 'rejected';
  kycVerified: boolean;
  hasValidLicenseForCountry: Record<string, boolean>;
  licenseNumber?: string;
  portraitUrl: string;
  galleryPhotos: { id: string; url: string; status: 'approved' | 'pending' | 'rejected' }[];
  socialAccounts: SocialAccountLink[];
  services: InfluencerService[];
  slots: CalendarSlot[];
}

export interface BookingRecord {
  id: string;
  bookingNumber: string;
  influencerId: string;
  influencerNameAr: string;
  influencerNameEn: string;
  companyName: string;
  serviceTitleAr: string;
  serviceTitleEn: string;
  targetCountryCode: string;
  slotDateUtc: string;
  status: BookingStatus;
  servicePriceMinor: number;
  commissionBps: number;
  buyerFeeBps: number;
  requiresDraft: boolean;
  revisionsAllowed: number;
  revisionsUsed: number;
  briefText: string;
  draftCaption?: string;
  proofUrl?: string;
  deadlineLabelAr: string;
  deadlineLabelEn: string;
}

export interface ChatMessage {
  id: string;
  senderNameAr: string;
  senderNameEn: string;
  senderType: 'company' | 'influencer';
  rawBody: string;
  timestampUtc: string;
}

export interface DisputeRecord {
  id: string;
  bookingNumber: string;
  companyName: string;
  influencerNameAr: string;
  influencerNameEn: string;
  amountFrozenMinor: number;
  reasonAr: string;
  reasonEn: string;
  evidenceDeadlineUtc: string;
  resolutionDeadlineUtc: string;
  decidedBySupport?: string;
  decisionOutcome?: string;
  payoutExecutedByFinance?: string;
}

export interface LedgerEntryRow {
  id: string;
  bookingNumber: string;
  accountCode: string;
  direction: 'debit' | 'credit';
  amountMinor: number;
  descriptionAr: string;
  descriptionEn: string;
  createdAtUtc: string;
}

export interface NotificationRecord {
  id: string;
  targetRole: UserRole | 'all';
  type: 'booking' | 'payment' | 'draft' | 'moderation' | 'dispute' | 'message';
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
  bookingNumber?: string;
  isRead: boolean;
  createdAtUtc: string;
}

