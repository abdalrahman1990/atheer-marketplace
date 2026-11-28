import React from 'react';
import { Globe, LogOut, Moon, ShieldCheck, Smartphone, Monitor, Sun } from 'lucide-react';
import { motion } from 'motion/react';
import type { AuthUserSession } from '../domain/permissions';
import { getPrimaryWorkspaceForRole } from '../domain/permissions';
import { ROLE_LABELS, t } from '../i18n/strings';
import type { Locale, SharedScreenId, ThemeMode, WorkspaceSection } from '../types/miqad';

interface WorkspaceToolbarProps {
  locale: Locale;
  theme: ThemeMode;
  currentUser: AuthUserSession | null;
  activeSection: WorkspaceSection;
  mobileViewport: boolean;
  unreadNotificationsCount?: number;
  onToggleLocale: () => void;
  onToggleTheme: () => void;
  onToggleMobileViewport: () => void;
  onSignOut: () => void;
  onSelectSection: (section: WorkspaceSection) => void;
  onSelectSharedTab: (screen: SharedScreenId) => void;
}

export const WorkspaceToolbar: React.FC<WorkspaceToolbarProps> = ({
  locale,
  theme,
  currentUser,
  activeSection,
  mobileViewport,
  unreadNotificationsCount = 0,
  onToggleLocale,
  onToggleTheme,
  onToggleMobileViewport,
  onSignOut,
  onSelectSection,
  onSelectSharedTab,
}) => {
  const primarySection = currentUser ? getPrimaryWorkspaceForRole(currentUser.role) : null;

  return (
    <div className="px-3 pt-2.5 sm:px-6 sm:pt-3">
      <div className="surface-2030 mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2.5 rounded-[20px] px-3.5 py-2 sm:gap-3 sm:px-4 sm:py-2.5">
        <div className="flex flex-wrap items-center gap-2.5">
          {currentUser ? (
            <>
              <div className="flex min-h-[38px] items-center gap-2 text-xs">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
                <span className="font-bold text-[var(--text-primary)]">
                  {locale === 'ar' ? currentUser.nameAr : currentUser.nameEn}
                </span>
                <span aria-hidden="true" className="text-[var(--text-secondary)]">·</span>
                <span className="font-semibold text-[var(--accent-primary)]">
                  {locale === 'ar'
                    ? ROLE_LABELS[currentUser.role].ar
                    : ROLE_LABELS[currentUser.role].en}
                </span>
              </div>
              <motion.button
                whileHover={{ y: -3 }}
                whileTap={{ y: 2 }}
                transition={{ type: 'spring', stiffness: 440, damping: 18 }}
                type="button"
                onClick={onSignOut}
                className="btn-modern-glass flex min-h-[38px] items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400"
              >
                <LogOut className="h-3.5 w-3.5 shrink-0" />
                <span>{t(locale, 'خروج / تبديل الحساب', 'Sign Out / Switch Role')}</span>
              </motion.button>
            </>
          ) : (
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)]">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
              <span>
                {t(
                  locale,
                  'سجل الدخول للوصول إلى الشاشات المصرح بها لحسابك',
                  'Sign in to unlock the screens permitted for your role',
                )}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          {currentUser && activeSection !== 'admin' && activeSection !== 'blueprint' && (
            <motion.button
              whileHover={{ y: -3 }}
              whileTap={{ y: 2 }}
              transition={{ type: 'spring', stiffness: 440, damping: 18 }}
              type="button"
              onClick={onToggleMobileViewport}
              className="btn-modern-glass hidden sm:flex min-h-[38px] items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-semibold"
            >
              {mobileViewport ? (
                <>
                  <Monitor className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]" />
                  <span>{t(locale, 'العرض المتجاوب', 'Full Canvas')}</span>
                </>
              ) : (
                <>
                  <Smartphone className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]" />
                  <span>{t(locale, 'معاينة إطار الجوال', 'Mobile App View')}</span>
                </>
              )}
            </motion.button>
          )}

          <motion.button
            whileHover={{ y: -3 }}
            whileTap={{ y: 2 }}
            transition={{ type: 'spring', stiffness: 440, damping: 18 }}
            type="button"
            onClick={onToggleLocale}
            className="btn-modern-glass flex min-h-[38px] items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-semibold"
          >
            <Globe className="h-3.5 w-3.5 shrink-0 text-[var(--accent-cyan)]" />
            <span>{locale === 'ar' ? 'English (LTR)' : 'العربية (RTL)'}</span>
          </motion.button>

          <motion.button
            whileHover={{ y: -3, rotate: 14 }}
            whileTap={{ y: 2 }}
            transition={{ type: 'spring', stiffness: 440, damping: 18 }}
            type="button"
            onClick={onToggleTheme}
            aria-label={t(locale, 'تبديل المظهر', 'Toggle theme')}
            className="btn-modern-glass flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl px-2.5 py-1.5 text-xs font-semibold"
          >
            {theme === 'light' ? (
              <Moon className="h-4 w-4 text-[var(--accent-violet)]" />
            ) : (
              <Sun className="h-4 w-4 text-[var(--accent-bronze)]" />
            )}
          </motion.button>
        </div>
      </div>

      {/* Mobile role-scoped section switcher */}
      {currentUser && primarySection && (
        <div className="no-scrollbar mt-2.5 flex md:hidden items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => onSelectSection(primarySection)}
            className={`min-h-[44px] whitespace-nowrap shrink-0 rounded-xl px-3.5 py-1 text-xs font-semibold ${
              activeSection === primarySection
                ? 'btn-modern-primary'
                : 'btn-modern-glass text-[var(--text-secondary)]'
            }`}
          >
            {primarySection === 'influencer'
              ? t(locale, 'المؤثر', 'Creator')
              : primarySection === 'company'
              ? t(locale, 'الشركة', 'Company')
              : t(locale, 'الإدارة', 'Admin')}
          </button>
          <button
            type="button"
            onClick={() => onSelectSharedTab('notifications')}
            className="btn-modern-glass flex min-h-[44px] items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl px-3.5 py-1 text-xs font-semibold text-[var(--text-primary)]"
          >
            <span>{t(locale, 'الإشعارات', 'Alerts')}</span>
            {unreadNotificationsCount > 0 && (
              <span className="font-mono-num flex h-4 min-w-4 items-center justify-center rounded bg-[var(--accent-bronze)] px-1 text-[10px] font-bold text-white">
                {unreadNotificationsCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => onSelectSharedTab('chat')}
            className={`min-h-[44px] whitespace-nowrap shrink-0 rounded-xl px-3.5 py-1 text-xs font-semibold ${
              activeSection === 'shared' ? 'btn-modern-primary' : 'btn-modern-glass text-[var(--text-secondary)]'
            }`}
          >
            {t(locale, 'المحادثة والإعدادات', 'Chat & Settings')}
          </button>
          <button
            type="button"
            onClick={() => onSelectSection('blueprint')}
            className={`min-h-[44px] whitespace-nowrap shrink-0 rounded-xl px-3.5 py-1 text-xs font-semibold ${
              activeSection === 'blueprint' ? 'btn-modern-primary' : 'btn-modern-glass text-[var(--text-secondary)]'
            }`}
          >
            {t(locale, 'الهيكل', 'Specs')}
          </button>
        </div>
      )}
    </div>
  );
};
