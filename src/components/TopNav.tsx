import React from 'react';
import { motion } from 'motion/react';
import { Icon3DAdminCube } from './Icons3D';
import type { AuthUserSession } from '../domain/permissions';
import { getPrimaryWorkspaceForRole } from '../domain/permissions';
import { t } from '../i18n/strings';
import type { Locale, SharedScreenId, WorkspaceSection } from '../types/miqad';

interface TopNavProps {
  locale: Locale;
  currentUser: AuthUserSession | null;
  activeSection: WorkspaceSection;
  activeSharedScreen: SharedScreenId;
  unreadNotificationsCount?: number;
  onSelectSection: (section: WorkspaceSection) => void;
  onSelectSharedTab: (screen: SharedScreenId) => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  locale,
  currentUser,
  activeSection,
  activeSharedScreen,
  unreadNotificationsCount = 0,
  onSelectSection,
  onSelectSharedTab,
}) => {
  const primarySection = currentUser ? getPrimaryWorkspaceForRole(currentUser.role) : null;

  const primaryLabel =
    primarySection === 'influencer'
      ? { ar: 'مساحة المؤثر', en: 'Creator Studio' }
      : primarySection === 'company'
      ? { ar: 'مساحة الشركة', en: 'Company Hub' }
      : { ar: 'لوحة الإدارة', en: 'Admin Console' };

  const navTabs: {
    key: string;
    ar: string;
    en: string;
    badge?: number;
    isActive: boolean;
    onClick: () => void;
  }[] = currentUser
    ? [
        {
          key: 'primary',
          ar: primaryLabel.ar,
          en: primaryLabel.en,
          isActive: activeSection === primarySection,
          onClick: () => primarySection && onSelectSection(primarySection),
        },
        {
          key: 'chat',
          ar: 'المحادثات',
          en: 'Messages',
          isActive: activeSection === 'shared' && activeSharedScreen === 'chat',
          onClick: () => onSelectSharedTab('chat'),
        },
        {
          key: 'notifications',
          ar: 'الإشعارات',
          en: 'Alerts',
          badge: unreadNotificationsCount,
          isActive: activeSection === 'shared' && activeSharedScreen === 'notifications',
          onClick: () => onSelectSharedTab('notifications'),
        },
        {
          key: 'settings',
          ar: 'الإعدادات',
          en: 'Settings',
          isActive:
            activeSection === 'shared' &&
            (activeSharedScreen === 'settings' || activeSharedScreen === 'delete_account'),
          onClick: () => onSelectSharedTab('settings'),
        },
      ]
    : [];

  return (
    <header className="sticky top-0 z-40 px-3 pt-2.5 sm:px-6 sm:pt-3.5">
      <div className="surface-2030 mx-auto flex max-w-7xl items-center justify-between gap-3 rounded-[22px] px-3.5 py-2 sm:gap-8 sm:rounded-[24px] sm:px-5 sm:py-2.5">
        {/* Zone 1: Brand Matte Block */}
        <motion.button
          whileHover={{ y: -3 }}
          whileTap={{ y: 2 }}
          transition={{ type: 'spring', stiffness: 440, damping: 18 }}
          type="button"
          onClick={() => {
            if (primarySection) onSelectSection(primarySection);
          }}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 rounded-2xl px-2 py-1 text-xl font-bold tracking-tight text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
        >
          <Icon3DAdminCube size={32} />
          <span
            className={`text-[var(--text-primary)] ${
              locale === 'ar' ? 'font-display-ar font-extrabold' : 'font-display-en text-2xl'
            }`}
          >
            {locale === 'ar' ? 'أثير' : 'Atheer'}
          </span>
        </motion.button>

        {/* Zone 2: Dynamic Role-Permitted Modular Matte Keycap Tabs */}
        {currentUser ? (
          <nav className="clay-inset hidden md:flex items-center gap-1.5 rounded-2xl p-1.5 text-xs font-semibold">
            {navTabs.map((item) => (
              <motion.button
                key={item.key}
                whileHover={!item.isActive ? { y: -2 } : { y: -1 }}
                whileTap={{ y: 1 }}
                transition={{ type: 'spring', stiffness: 450, damping: 20 }}
                type="button"
                onClick={item.onClick}
                className={`relative whitespace-nowrap shrink-0 rounded-xl px-4 py-2 transition-colors ${
                  item.isActive
                    ? 'text-[#0f172a] font-bold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {item.isActive && (
                  <motion.span
                    layoutId="mainBarPiece"
                    transition={{ type: 'spring', stiffness: 440, damping: 26 }}
                    className="silver-active-surface absolute inset-0 rounded-xl"
                  />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  <span>{t(locale, item.ar, item.en)}</span>
                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <span
                      className={`font-mono-num inline-flex h-4 min-w-4 items-center justify-center rounded px-1 text-[10px] font-bold ${
                        item.isActive
                          ? 'bg-[#0f172a]/15 text-[#0f172a]'
                          : 'bg-[var(--accent-bronze)] text-white'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </span>
              </motion.button>
            ))}
          </nav>
        ) : (
          <div className="hidden md:flex items-center text-xs font-semibold text-[var(--text-secondary)] whitespace-nowrap shrink-0">
            {t(
              locale,
              'منصة واحدة للشركات والمؤثرين بصلاحيات مخصصة لكل حساب',
              'One App for Companies & Creators · Role-Based Access',
            )}
          </div>
        )}

        {/* Zone 3: Floating Primary Spec Switcher Button */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => {
              if (activeSection === 'blueprint') {
                onSelectSection(primarySection ?? 'company');
              } else {
                onSelectSection('blueprint');
              }
            }}
            className="btn-modern-primary btn-float min-h-[40px] whitespace-nowrap shrink-0 rounded-xl px-3 text-[11px] font-semibold sm:min-h-[42px] sm:px-4 sm:text-xs"
          >
            {activeSection === 'blueprint'
              ? t(locale, 'العودة لتطبيق أثير', 'Back to Atheer')
              : t(locale, 'ملفات النظام', 'App Specs')}
          </button>
        </div>
      </div>
    </header>
  );
};
