import React from 'react';
import { ArrowUp, Bell, Home, MessageSquare } from 'lucide-react';
import { motion } from 'motion/react';
import type { AuthUserSession } from '../domain/permissions';
import { getPrimaryWorkspaceForRole } from '../domain/permissions';
import { t } from '../i18n/strings';
import type { Locale, SharedScreenId, WorkspaceSection } from '../types/miqad';

interface FloatingActionDockProps {
  locale: Locale;
  currentUser: AuthUserSession | null;
  activeSection: WorkspaceSection;
  unreadNotificationsCount?: number;
  onSelectSection: (section: WorkspaceSection) => void;
  onSelectSharedTab: (screen: SharedScreenId) => void;
}

export const FloatingActionDock: React.FC<FloatingActionDockProps> = ({
  locale,
  currentUser,
  activeSection,
  unreadNotificationsCount = 0,
  onSelectSection,
  onSelectSharedTab,
}) => {
  const scrollToTop = () => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  if (!currentUser) {
    return (
      <div className="fixed bottom-5 end-5 z-30 hidden sm:flex items-center gap-2.5">
        <motion.button
          whileHover={{ y: -5, scale: 1.06 }}
          whileTap={{ y: 2, scale: 0.95 }}
          transition={{ type: 'spring', stiffness: 420, damping: 18 }}
          type="button"
          onClick={scrollToTop}
          aria-label={t(locale, 'العودة للأعلى', 'Back to top')}
          className="btn-modern-glass btn-float flex h-12 w-12 items-center justify-center rounded-2xl"
        >
          <ArrowUp className="h-5 w-5 text-[var(--accent-primary)]" />
        </motion.button>
      </div>
    );
  }

  const primarySection = getPrimaryWorkspaceForRole(currentUser.role);

  return (
    <div className="fixed bottom-5 end-5 z-30 hidden sm:flex items-center gap-2.5">
      <motion.button
        whileHover={{ y: -5, scale: 1.04 }}
        whileTap={{ y: 2, scale: 0.95 }}
        transition={{ type: 'spring', stiffness: 420, damping: 18 }}
        type="button"
        onClick={() => onSelectSection(primarySection)}
        className={`btn-float flex min-h-[46px] items-center gap-2 whitespace-nowrap shrink-0 rounded-2xl px-4 py-2 text-xs font-semibold ${
          activeSection === primarySection ? 'btn-modern-primary' : 'btn-modern-glass'
        }`}
      >
        <Home className="h-4 w-4" />
        <span>
          {primarySection === 'influencer'
            ? t(locale, 'مساحة المؤثر', 'Creator Studio')
            : primarySection === 'company'
            ? t(locale, 'مساحة الشركة', 'Company Hub')
            : t(locale, 'لوحة الإدارة', 'Admin Console')}
        </span>
      </motion.button>

      <motion.button
        whileHover={{ y: -5, scale: 1.04 }}
        whileTap={{ y: 2, scale: 0.95 }}
        transition={{ type: 'spring', stiffness: 420, damping: 18 }}
        type="button"
        onClick={() => onSelectSharedTab('notifications')}
        className="btn-modern-glass btn-float relative flex min-h-[46px] items-center gap-2 whitespace-nowrap shrink-0 rounded-2xl px-4 py-2 text-xs font-semibold"
      >
        <Bell className="h-4 w-4 text-[var(--accent-primary)]" />
        <span>{t(locale, 'الإشعارات', 'Alerts')}</span>
        {unreadNotificationsCount > 0 && (
          <span className="font-mono-num flex h-5 min-w-5 items-center justify-center rounded-md bg-[var(--accent-bronze)] px-1 text-[10px] font-bold text-white">
            {unreadNotificationsCount}
          </span>
        )}
      </motion.button>

      <motion.button
        whileHover={{ y: -5, scale: 1.04 }}
        whileTap={{ y: 2, scale: 0.95 }}
        transition={{ type: 'spring', stiffness: 420, damping: 18 }}
        type="button"
        onClick={() => onSelectSharedTab('chat')}
        className={`btn-float flex min-h-[46px] items-center gap-2 whitespace-nowrap shrink-0 rounded-2xl px-4 py-2 text-xs font-semibold ${
          activeSection === 'shared' ? 'btn-modern-primary' : 'btn-modern-glass'
        }`}
      >
        <MessageSquare className="h-4 w-4" />
        <span>{t(locale, 'المحادثة', 'Messages')}</span>
      </motion.button>

      <motion.button
        whileHover={{ y: -5, scale: 1.06 }}
        whileTap={{ y: 2, scale: 0.95 }}
        transition={{ type: 'spring', stiffness: 420, damping: 18 }}
        type="button"
        onClick={scrollToTop}
        aria-label={t(locale, 'العودة للأعلى', 'Back to top')}
        className="btn-modern-glass btn-float flex h-[46px] w-[46px] items-center justify-center rounded-2xl"
      >
        <ArrowUp className="h-4 w-4 text-[var(--accent-primary)]" />
      </motion.button>
    </div>
  );
};
