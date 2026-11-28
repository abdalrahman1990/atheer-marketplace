import type {
  AdminScreenId,
  CompanyScreenId,
  InfluencerScreenId,
  SharedScreenId,
  UserRole,
  WorkspaceSection,
} from '../types/miqad.ts';

export interface AuthUserSession {
  id: string;
  email: string;
  nameAr: string;
  nameEn: string;
  role: UserRole;
  avatarUrl?: string;
}

export const DEMO_ACCOUNTS: AuthUserSession[] = [
  {
    id: 'usr-comp-owner',
    email: 'ahmad@maisonlumiere.com',
    nameAr: 'حساب الشركة / العميل · Maison Lumière',
    nameEn: 'Company / Client · Maison Lumière',
    role: 'company_owner',
  },
  {
    id: 'usr-creator-1',
    email: 'layan@atheer.app',
    nameAr: 'حساب المؤثر · ليان العتيبي',
    nameEn: 'Creator · Layan Al-Otaibi',
    role: 'influencer',
    avatarUrl: '/src/assets/images/influencer_portrait_1_1795665660617.jpg',
  },
  {
    id: 'usr-admin-super',
    email: 'super@atheer.app',
    nameAr: 'لوحة الإدارة · أثير',
    nameEn: 'Admin Dashboard · Atheer',
    role: 'admin_super',
  },
];

export function getPrimaryWorkspaceForRole(role: UserRole): WorkspaceSection {
  if (role.startsWith('company_')) return 'company';
  if (role === 'influencer' || role === 'talent_manager') return 'influencer';
  return 'admin';
}

export function canAccessWorkspace(role: UserRole, section: WorkspaceSection): boolean {
  if (section === 'shared' || section === 'blueprint') return true;
  if (section === 'company') return role.startsWith('company_');
  if (section === 'influencer') return role === 'influencer' || role === 'talent_manager';
  if (section === 'admin') return role.startsWith('admin_');
  return false;
}

export function getAllowedCompanyScreens(role: UserRole): CompanyScreenId[] {
  if (role === 'company_owner') {
    return [
      'home',
      'search',
      'profile',
      'favorites',
      'calendar_brief',
      'checkout',
      'bookings',
      'draft_review',
      'invoices',
      'team',
    ];
  }
  if (role === 'company_campaign') {
    return [
      'home',
      'search',
      'profile',
      'favorites',
      'calendar_brief',
      'bookings',
      'draft_review',
    ];
  }
  if (role === 'company_finance') {
    return ['home', 'checkout', 'bookings', 'invoices'];
  }
  return [];
}

export function getAllowedInfluencerScreens(role: UserRole): InfluencerScreenId[] {
  if (role === 'influencer') {
    return [
      'earnings',
      'profile_photos',
      'accounts',
      'verification',
      'services',
      'calendar',
      'requests',
      'deliverables',
      'payout_account',
    ];
  }
  if (role === 'talent_manager') {
    return [
      'profile_photos',
      'accounts',
      'verification',
      'services',
      'calendar',
      'requests',
      'deliverables',
    ];
  }
  return [];
}

export function getAllowedAdminScreens(role: UserRole): AdminScreenId[] {
  if (role === 'admin_support') {
    return ['verification', 'bookings', 'disputes', 'reports'];
  }
  if (role === 'admin_finance') {
    return ['bookings', 'finance', 'ledger'];
  }
  if (role === 'admin_super') {
    return [
      'verification',
      'bookings',
      'disputes',
      'finance',
      'commissions',
      'reports',
      'ledger',
    ];
  }
  return [];
}

export function getAllowedSharedScreens(_role: UserRole): SharedScreenId[] {
  return ['chat', 'notifications', 'settings', 'delete_account'];
}

export function getRolePermissionsSummary(role: UserRole): { ar: string[]; en: string[] } {
  switch (role) {
    case 'influencer':
      return {
        ar: ['ملف المؤثر والصور', 'الخدمات والتقويم', 'قبول الطلبات والمسودات', 'الأرباح وحساب الصرف'],
        en: ['Creator Profile & Photos', 'Services & Calendar', 'Requests & Drafts', 'Earnings & Payout Bank'],
      };
    case 'talent_manager':
      return {
        ar: ['إدارة الطلبات والتقويم', 'المحادثة والمسودات', 'ممنوع: الأرباح وحساب الصرف'],
        en: ['Requests & Calendar', 'Chat & Drafts', 'Restricted: Earnings & Payout Bank'],
      };
    case 'company_owner':
      return {
        ar: ['كل صلاحيات الشركة', 'البحث والحجز واعتماد المسودة', 'الدفع والفواتير وإدارة الفريق'],
        en: ['Full Company Access', 'Search, Book & Draft Approval', 'Checkout, Invoices & Team'],
      };
    case 'company_campaign':
      return {
        ar: ['البحث والحجز', 'إرسال الموجز واعتماد المسودة', 'ممنوع: الدفع والفواتير والفريق'],
        en: ['Search & Booking', 'Briefs & Draft Approval', 'Restricted: Checkout, Invoices & Team'],
      };
    case 'company_finance':
      return {
        ar: ['إتمام الدفع والفواتير', 'متابعة الحجوزات', 'ممنوع: البحث والحجز واعتماد المسودة والفريق'],
        en: ['Checkout & Invoices', 'Bookings Overview', 'Restricted: Search, Booking, Drafts & Team'],
      };
    case 'admin_support':
      return {
        ar: ['اعتماد الصور والرخص', 'إدارة النزاعات والبلاغات', 'ممنوع: تنفيذ التحويلات المالية'],
        en: ['Photo & KYC Approval', 'Disputes & Moderation', 'Restricted: Finance Payout Execution'],
      };
    case 'admin_finance':
      return {
        ar: ['تنفيذ الصرف والاسترداد', 'دفتر القيد المزدوج', 'ممنوع: قرار النزاعات والعمولات'],
        en: ['Execute Payouts & Refunds', 'Double-Entry Ledger', 'Restricted: Dispute Decisions & Fees'],
      };
    case 'admin_super':
      return {
        ar: ['إدارة شاملة للمنصة', 'تعديل العمولات والدول', 'رقابة كاملة'],
        en: ['Full Platform Control', 'Country Commissions & Rules', 'Full Oversight'],
      };
  }
}
