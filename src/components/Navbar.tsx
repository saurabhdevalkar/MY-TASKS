import React from 'react';
import { 
  CheckSquare, 
  Compass, 
  BarChart3, 
  Sun, 
  Moon, 
  DownloadCloud, 
  Timer, 
  MapPin
} from 'lucide-react';
import { getHijriDate } from '../utils/prayerEngine';

export type NavTab = 'tasks' | 'salah' | 'progress';

interface NavbarProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onOpenBackupModal: () => void;
  onOpenTimeLogger: () => void;
  todaySalahCompletedCount: number;
  todayTasksCompletedCount: number;
  todayTasksTotalCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onTabChange,
  theme,
  onToggleTheme,
  onOpenBackupModal,
  onOpenTimeLogger,
  todaySalahCompletedCount,
  todayTasksCompletedCount,
  todayTasksTotalCount,
}) => {
  const now = new Date();
  const hijriStr = getHijriDate(now);

  const isDark = theme === 'dark';

  return (
    <header style={{
      position: 'sticky',
      top: 0,
      zIndex: 40,
      backdropFilter: 'blur(20px)',
      WebkitBackdropFilter: 'blur(20px)',
      backgroundColor: isDark ? 'rgba(0, 0, 0, 0.8)' : 'rgba(245, 245, 247, 0.85)',
      borderBottom: '1px solid var(--border-subtle)',
      marginBottom: '2.5rem',
    }}>
      <div style={{
        maxWidth: '1320px',
        margin: '0 auto',
        padding: '0.9rem 1.5rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1.25rem',
      }}>
        {/* Brand & Location Info */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{
              width: '38px',
              height: '38px',
              borderRadius: '10px',
              backgroundColor: isDark ? '#FFFFFF' : '#000000',
              color: isDark ? '#000000' : '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              fontSize: '1.2rem',
            }}>
              ◈
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: '1.15rem', letterSpacing: '-0.03em' }}>
                Clarity Hub
              </div>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem',
                fontSize: '0.75rem',
                color: 'var(--text-secondary)',
                fontWeight: 500,
              }}>
                <MapPin size={12} />
                <span>Nagpur, MH</span>
                <span style={{ opacity: 0.4 }}>•</span>
                <span>{hijriStr}</span>
              </div>
            </div>
          </div>
        </div>

        {/* 3 Main Tabs: TASKS | SALAH | PROGRESS */}
        <nav style={{
          display: 'flex',
          alignItems: 'center',
          backgroundColor: 'var(--bg-surface-elevated)',
          padding: '0.25rem',
          borderRadius: '12px',
          border: '1px solid var(--border-subtle)',
        }}>
          {(['tasks', 'salah', 'progress'] as NavTab[]).map((tab) => {
            const isActive = activeTab === tab;
            const icon = tab === 'tasks' ? <CheckSquare size={15} /> : tab === 'salah' ? <Compass size={15} /> : <BarChart3 size={15} />;
            const badgeCount = tab === 'tasks' && todayTasksTotalCount > 0 
              ? `${todayTasksCompletedCount}/${todayTasksTotalCount}`
              : tab === 'salah' 
                ? `${todaySalahCompletedCount}/5`
                : null;

            return (
              <button
                key={tab}
                id={`tab-${tab}`}
                onClick={() => onTabChange(tab)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '0.5rem 1.1rem',
                  borderRadius: '9px',
                  border: 'none',
                  backgroundColor: isActive ? (isDark ? '#FFFFFF' : '#000000') : 'transparent',
                  color: isActive ? (isDark ? '#000000' : '#FFFFFF') : 'var(--text-secondary)',
                  fontWeight: 700,
                  fontSize: '0.825rem',
                  letterSpacing: '0.04em',
                  cursor: 'pointer',
                  textTransform: 'uppercase',
                  transition: 'all 0.2s ease',
                }}
              >
                {icon}
                <span>{tab}</span>
                {badgeCount && (
                  <span style={{
                    fontSize: '0.7rem',
                    backgroundColor: isActive ? (isDark ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.25)') : 'var(--bg-surface-subtle)',
                    padding: '0.1rem 0.4rem',
                    borderRadius: '999px',
                    fontWeight: 700,
                  }}>
                    {badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Action buttons: Focus timer, Backup, Theme */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <button
            id="btn-open-timelogger"
            onClick={onOpenTimeLogger}
            title="Track Focus / Study / Workout Time"
            className="btn-secondary"
            style={{ padding: '0.5rem 0.85rem', fontSize: '0.8rem' }}
          >
            <Timer size={15} />
            <span>Focus Log</span>
          </button>

          <button
            id="btn-backup-modal"
            onClick={onOpenBackupModal}
            title="Export or Import Local Backup JSON"
            className="btn-secondary"
            style={{ padding: '0.5rem 0.85rem', fontSize: '0.8rem' }}
          >
            <DownloadCloud size={15} />
            <span>Backup</span>
          </button>

          <button
            id="btn-toggle-theme"
            onClick={onToggleTheme}
            title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
            style={{
              background: 'var(--bg-surface-elevated)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-primary)',
              borderRadius: '10px',
              padding: '0.55rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </div>
    </header>
  );
};
