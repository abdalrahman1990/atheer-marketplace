import type { BookingStatus, Locale, UserRole } from '../types/miqad';

export const STATUS_LABELS: Record<BookingStatus, { ar: string; en: string }> = {
  requested: { ar: 'طلب جديد', en: 'Requested' },
  countered: { ar: 'عرض مقابل', en: 'Countered' },
  awaiting_payment: { ar: 'بانتظار الدفع', en: 'Awaiting Payment' },
  confirmed: { ar: 'مؤكد ومدفوع', en: 'Confirmed' },
  draft_submitted: { ar: 'مسودة مرفوعة', en: 'Draft Submitted' },
  revision_requested: { ar: 'مطلوب تعديل', en: 'Revision Requested' },
  approved: { ar: 'مسودة معتمدة', en: 'Approved' },
  published: { ar: 'تم النشر', en: 'Published' },
  completed: { ar: 'مكتمل ومصروف', en: 'Completed' },
  disputed: { ar: 'قيد النزاع', en: 'Disputed' },
  declined: { ar: 'مرفوض', en: 'Declined' },
  expired: { ar: 'منتهي المهلة', en: 'Expired' },
  cancelled: { ar: 'ملغى', en: 'Cancelled' },
};

export const ROLE_LABELS: Record<UserRole, { ar: string; en: string }> = {
  company_owner: { ar: 'حساب الشركة / العميل', en: 'Company / Client Account' },
  company_campaign: { ar: 'شركة · مسؤول حملات', en: 'Company · Campaign Mgr' },
  company_finance: { ar: 'شركة · مسؤول مالي', en: 'Company · Finance Mgr' },
  influencer: { ar: 'حساب المؤثر', en: 'Creator Account' },
  talent_manager: { ar: 'مدير أعمال المؤثر', en: 'Talent Manager' },
  admin_support: { ar: 'إدارة · الدعم والنزاعات', en: 'Admin · Support' },
  admin_finance: { ar: 'إدارة · المالية والصرف', en: 'Admin · Finance' },
  admin_super: { ar: 'لوحة الإدارة', en: 'Admin Dashboard' },
};

export function t(locale: Locale, ar: string, en: string): string {
  return locale === 'ar' ? ar : en;
}
