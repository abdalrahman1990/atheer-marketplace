import React, { useState } from 'react';
import { LogIn, ShieldCheck } from 'lucide-react';
import { motion } from 'motion/react';
import {
  Icon3DAdminCube,
  Icon3DCreator,
  Icon3DEscrow,
  Icon3DTeam,
} from './Icons3D';
import { HoverLiftCard, ScreenTransition, StaggerItem, StaggerList } from './MotionPrimitives';
import { DEMO_ACCOUNTS, getRolePermissionsSummary } from '../domain/permissions';
import { ROLE_LABELS, t } from '../i18n/strings';
import type { Locale, UserRole } from '../types/miqad';

export interface LoginSubmission {
  mode: 'password' | 'demo';
  email?: string;
  password?: string;
  role?: UserRole;
}

interface AuthLoginViewProps {
  locale: Locale;
  onLogin: (submission: LoginSubmission) => void | Promise<void>;
  externalError?: string | null;
}

export const AuthLoginView: React.FC<AuthLoginViewProps> = ({
  locale,
  onLogin,
  externalError,
}) => {
  const [provider, setProvider] = useState<'email' | 'apple' | 'google'>('email');
  const [email, setEmail] = useState('ahmad@maisonlumiere.com');
  const [password, setPassword] = useState('AtheerDemo2026!');
  const [selectedRole, setSelectedRole] = useState<UserRole>('company_owner');
  const [submitting, setSubmitting] = useState(false);

  const triggerLogin = async (payload: LoginSubmission) => {
    setSubmitting(true);
    try {
      await onLogin(payload);
    } finally {
      setSubmitting(false);
    }
  };

  const handleManualLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (provider === 'email') {
      await triggerLogin({
        mode: 'password',
        email: email.trim(),
        password,
        role: selectedRole,
      });
    } else {
      await triggerLogin({
        mode: 'demo',
        role: selectedRole,
      });
    }
  };

  const getRoleIcon = (role: UserRole) => {
    if (role === 'influencer') return <Icon3DCreator size={38} />;
    if (role === 'company_owner') return <Icon3DTeam size={38} />;
    return <Icon3DAdminCube size={38} />;
  };

  const accountHighlights: Record<string, { ar: string[]; en: string[]; stepAr: string; stepEn: string }> = {
    company_owner: {
      stepAr: '٠١ · حساب الشركة / العميل',
      stepEn: '01 · Company / Client Account',
      ar: [
        'تصفح المؤثرين وحجز المواعيد الإعلانية',
        'إتمام الدفع عبر الضمان ومراجعة المسودات',
        'الفواتير والمحادثة والإشعارات الفورية',
      ],
      en: [
        'Search creators & book verified ad slots',
        'Escrow checkout, draft approval & completion',
        'Invoices, live messaging & real-time alerts',
      ],
    },
    influencer: {
      stepAr: '٠٢ · حساب المؤثر',
      stepEn: '02 · Creator Account',
      ar: [
        'إدارة الخدمات والأسعار وتقويم التوفر',
        'قبول الطلبات ورفع المسودات وإثبات النشر',
        'متابعة الأرباح وحساب الصرف البنكي',
      ],
      en: [
        'Manage ad services, pricing & open slots',
        'Accept requests, upload drafts & proof links',
        'Track net earnings & payout bank settings',
      ],
    },
    admin_super: {
      stepAr: '٠٣ · لوحة الإدارة',
      stepEn: '03 · Admin Dashboard',
      ar: [
        'اعتماد ملفات وصور ورخص المؤثرين',
        'مراقبة الحجوزات وحل النزاعات وتنفيذ الصرف',
        'دفتر القيد المزدوج وتعديل عمولات الدول',
      ],
      en: [
        'Approve creator profiles, photos & licenses',
        'Monitor bookings, resolve disputes & payouts',
        'Double-entry ledger & country commission rules',
      ],
    },
  };

  return (
    <ScreenTransition screenKey="auth-gate" className="mx-auto max-w-7xl px-3 py-5 sm:px-6 sm:py-8">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start lg:gap-8">
        {/* Left: Unified App Sign-In Block */}
        <div className="lg:col-span-5">
          <div className="surface-2030 rounded-[28px] p-6 sm:p-8">
            <div className="mb-5 flex items-center gap-3.5">
              <Icon3DEscrow size={46} floating />
              <div>
                <p className="text-xs font-bold text-[var(--accent-primary)]">
                  {t(locale, 'تطبيق أثير الموحد', 'Unified Atheer App')}
                </p>
                <h1 className="headline-balance text-2xl font-bold text-[var(--text-primary)]">
                  {t(locale, 'تسجيل الدخول حسب الصلاحية', 'Role-Based Sign In')}
                </h1>
              </div>
            </div>

            <p className="mb-6 text-xs leading-relaxed text-[var(--text-secondary)]">
              {t(
                locale,
                'تطبيق أثير يضم ثلاثة حسابات رئيسية فقط: حساب الشركة/العميل، وحساب المؤثر، ولوحة الإدارة.',
                'Atheer uses three unified accounts: Company / Client Account, Creator Account, and Admin Dashboard.',
              )}
            </p>

            <div className="clay-inset mb-6 grid grid-cols-3 gap-1.5 rounded-2xl p-1.5">
              {(['email', 'apple', 'google'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setProvider(p)}
                  className={`min-h-[42px] whitespace-nowrap shrink-0 rounded-xl text-xs transition-all ${
                    provider === p
                      ? 'silver-active-surface font-bold text-[#0f172a]'
                      : 'font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]/70 hover:text-[var(--text-primary)]'
                  }`}
                >
                  {p === 'email' ? t(locale, 'البريد', 'Email') : p === 'apple' ? 'Apple ID' : 'Google'}
                </button>
              ))}
            </div>

            <form onSubmit={handleManualLogin} className="space-y-4">
              {provider === 'email' && (
                <>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
                      {t(locale, 'البريد الإلكتروني', 'Email Address')}
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="clay-inset min-h-[44px] w-full rounded-2xl px-4 text-sm text-[var(--text-primary)]"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
                      {t(locale, 'كلمة المرور', 'Password')}
                    </label>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="clay-inset min-h-[44px] w-full rounded-2xl px-4 text-sm text-[var(--text-primary)]"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
                  {t(locale, 'نوع الحساب', 'Account Type')}
                </label>
                <select
                  value={selectedRole}
                  onChange={(e) => {
                    const nextRole = e.target.value as UserRole;
                    setSelectedRole(nextRole);
                    const match = DEMO_ACCOUNTS.find((a) => a.role === nextRole);
                    if (match) setEmail(match.email);
                  }}
                  className="clay-inset min-h-[44px] w-full rounded-2xl px-4 text-sm font-medium text-[var(--text-primary)]"
                >
                  {DEMO_ACCOUNTS.map((acc) => (
                    <option key={acc.role} value={acc.role}>
                      {locale === 'ar' ? ROLE_LABELS[acc.role].ar : ROLE_LABELS[acc.role].en}
                    </option>
                  ))}
                </select>
              </div>

              {externalError && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/12 px-4 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300">
                  {externalError}
                </div>
              )}

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-modern-primary btn-float flex min-h-[48px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-2xl px-6 text-sm font-semibold disabled:opacity-60"
                >
                  <LogIn className="h-4 w-4 shrink-0" />
                  <span>
                    {submitting
                      ? t(locale, 'جاري التحقق...', 'Signing in...')
                      : provider === 'email'
                      ? t(locale, 'دخول إلى مساحتي المصرح بها', 'Sign In to My Permitted Workspace')
                      : t(
                          locale,
                          `متابعة عبر ${provider === 'apple' ? 'Apple' : 'Google'}`,
                          `Continue with ${provider === 'apple' ? 'Apple' : 'Google'}`,
                        )}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Right: 3-Account Quick Login Directory */}
        <div className="lg:col-span-7 space-y-6">
          <div className="surface-2030 rounded-[28px] p-6 sm:p-7">
            <div className="mb-6 flex items-center gap-3 border-b border-[var(--border-hairline)] pb-4">
              <ShieldCheck className="h-5 w-5 shrink-0 text-[var(--accent-primary)]" />
              <div>
                <h2 className="text-lg font-bold text-[var(--text-primary)]">
                  {t(locale, 'الحسابات الثلاثة في أثير', '3 Accounts in Atheer')}
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  {t(
                    locale,
                    'اختر حساب الشركة/العميل أو حساب المؤثر أو لوحة الإدارة للدخول مباشرة.',
                    'Choose Company / Client, Creator, or Admin Dashboard to sign in directly.',
                  )}
                </p>
              </div>
            </div>

            <StaggerList className="grid grid-cols-1 gap-4">
              {DEMO_ACCOUNTS.map((acc) => {
                const info = accountHighlights[acc.role];
                const items = info
                  ? locale === 'ar'
                    ? info.ar
                    : info.en
                  : locale === 'ar'
                  ? getRolePermissionsSummary(acc.role).ar
                  : getRolePermissionsSummary(acc.role).en;
                return (
                  <StaggerItem key={acc.id}>
                    <motion.button
                      whileHover={{ y: -4 }}
                      whileTap={{ y: 2 }}
                      transition={{ type: 'spring', stiffness: 420, damping: 20 }}
                      type="button"
                      disabled={submitting}
                      onClick={() => triggerLogin({ mode: 'demo', role: acc.role })}
                      className="w-full text-start"
                    >
                      <HoverLiftCard className="flex flex-col gap-3 p-5">
                        <div className="flex items-start gap-3.5">
                          {getRoleIcon(acc.role)}
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-[var(--accent-primary)]">
                              {info
                                ? t(locale, info.stepAr, info.stepEn)
                                : locale === 'ar'
                                ? ROLE_LABELS[acc.role].ar
                                : ROLE_LABELS[acc.role].en}
                            </p>
                            <p className="truncate text-base font-bold text-[var(--text-primary)]">
                              {locale === 'ar' ? ROLE_LABELS[acc.role].ar : ROLE_LABELS[acc.role].en}
                            </p>
                            <p className="truncate font-mono-num text-[11px] text-[var(--text-secondary)]">
                              {acc.email}
                            </p>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 gap-1.5 border-t border-[var(--border-hairline)] pt-3 text-xs text-[var(--text-secondary)] sm:grid-cols-3">
                          {items.map((line, i) => (
                            <p key={i} className="leading-relaxed">
                              · {line}
                            </p>
                          ))}
                        </div>
                      </HoverLiftCard>
                    </motion.button>
                  </StaggerItem>
                );
              })}
            </StaggerList>
          </div>
        </div>
      </div>
    </ScreenTransition>
  );
};
