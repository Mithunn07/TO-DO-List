import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BarChart3,
  Calendar,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  LayoutDashboard,
  ListTodo,
  LogOut,
  Moon,
  Settings,
  Star,
  Sun,
  SunMedium,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import type { NavView } from '../../types';

interface SidebarProps {
  activeView: NavView;
  onSelectView: (view: NavView) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  counts: {
    allPending: number;
    todayPending: number;
    upcomingPending: number;
    importantPending: number;
    completedTotal: number;
  };
}

export function Sidebar({
  activeView,
  onSelectView,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  counts,
}: SidebarProps) {
  const { profile, user, signOut } = useAuth();
  const { resolvedTheme, toggleTheme } = useTheme();
  const [avatarFailed, setAvatarFailed] = useState(false);

  const navItems: Array<{
    id: NavView;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'tasks', label: 'My Tasks', icon: ListTodo, count: counts.allPending },
    { id: 'today', label: 'Today', icon: SunMedium, count: counts.todayPending },
    { id: 'upcoming', label: 'Upcoming', icon: CalendarClock, count: counts.upcomingPending },
    { id: 'calendar', label: 'Calendar', icon: Calendar },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'completed', label: 'Completed', icon: CheckCircle2, count: counts.completedTotal },
    { id: 'important', label: 'Important', icon: Star, count: counts.importantPending },
    { id: 'categories', label: 'Categories', icon: FolderKanban },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const displayName = profile?.full_name || user?.email?.split('@')[0] || 'User';
  const displayEmail = profile?.email || user?.email || '';
  const avatarUrl = profile?.avatar_url;
  const initials = displayName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const renderSidebarContent = (isMobileDrawer: boolean) => {
    const isCompact = collapsed && !isMobileDrawer;

    return (
      <div className="flex flex-col h-full bg-white dark:bg-[#1B1E25] border-r border-[#E9EBF0] dark:border-[#272B36]">
        {/* Brand & Collapse button */}
        <div
          className={`flex items-center h-16 px-4 border-b border-[#E9EBF0] dark:border-[#272B36] shrink-0 ${
            isCompact ? 'justify-center' : 'justify-between'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              onSelectView('dashboard');
              if (isMobileDrawer) onCloseMobile();
            }}
            className="flex items-center gap-2.5 text-left cursor-pointer focus-visible:outline-none"
          >
            <div className="h-8 w-8 rounded-lg bg-[#6C63FF] dark:bg-[#9385FF] flex items-center justify-center text-white dark:text-[#111318] shrink-0">
              <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current" strokeWidth="2.4">
                <path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            {!isCompact && (
              <span className="text-base font-bold tracking-tight text-[#17191F] dark:text-[#F4F5F7] whitespace-nowrap">
                TASKFLOW
              </span>
            )}
          </button>

          {isMobileDrawer ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation"
              className="p-1.5 rounded-lg text-[#858B98] hover:text-[#17191F] dark:hover:text-[#F4F5F7] hover:bg-[#F7F8FA] dark:hover:bg-[#232732] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            !isCompact && (
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label="Collapse sidebar"
                title="Collapse sidebar"
                className="p-1.5 rounded-lg text-[#858B98] hover:text-[#17191F] dark:hover:text-[#F4F5F7] hover:bg-[#F7F8FA] dark:hover:bg-[#232732] cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            )
          )}
        </div>

        {/* Expand button when collapsed on desktop */}
        {isCompact && (
          <div className="flex justify-center pt-3 pb-1">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="p-2 rounded-lg text-[#858B98] hover:text-[#17191F] dark:hover:text-[#F4F5F7] hover:bg-[#F7F8FA] dark:hover:bg-[#232732] cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Main navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectView(item.id);
                  if (isMobileDrawer) onCloseMobile();
                }}
                title={isCompact ? item.label : undefined}
                className={`w-full flex items-center gap-3 rounded-lg transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                  isCompact ? 'justify-center px-2 py-2.5' : 'px-3 py-2.5'
                } ${
                  active
                    ? 'bg-[#6C63FF]/10 dark:bg-[#9385FF]/15 text-[#6C63FF] dark:text-[#9385FF] font-semibold'
                    : 'text-[#858B98] dark:text-[#9298A5] hover:text-[#17191F] dark:hover:text-[#F4F5F7] hover:bg-[#F7F8FA] dark:hover:bg-[#232732] font-medium'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!isCompact && (
                  <>
                    <span className="flex-1 text-left text-sm truncate">{item.label}</span>
                    {typeof item.count === 'number' && item.count > 0 && (
                      <span
                        className={`text-xs font-mono-tabular tabular-nums ${
                          active
                            ? 'text-[#6C63FF] dark:text-[#9385FF]'
                            : 'text-[#858B98] dark:text-[#9298A5]'
                        }`}
                      >
                        {item.count}
                      </span>
                    )}
                  </>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom User Profile & Theme / Logout */}
        <div className="border-t border-[#E9EBF0] dark:border-[#272B36] p-3 space-y-2.5 shrink-0">
          {/* Theme & Logout actions */}
          <div
            className={`flex items-center gap-1.5 ${
              isCompact ? 'flex-col' : 'justify-between'
            }`}
          >
            <button
              type="button"
              onClick={toggleTheme}
              title={resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className={`flex items-center gap-2 rounded-lg text-xs font-medium text-[#858B98] dark:text-[#9298A5] hover:text-[#17191F] dark:hover:text-[#F4F5F7] hover:bg-[#F7F8FA] dark:hover:bg-[#232732] transition-colors cursor-pointer ${
                isCompact ? 'p-2.5' : 'px-2.5 py-2 flex-1'
              }`}
            >
              {resolvedTheme === 'dark' ? (
                <Sun className="h-4 w-4 shrink-0" />
              ) : (
                <Moon className="h-4 w-4 shrink-0" />
              )}
              {!isCompact && (
                <span className="whitespace-nowrap">
                  {resolvedTheme === 'dark' ? 'Light mode' : 'Dark mode'}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={signOut}
              title="Log out"
              aria-label="Log out"
              className={`flex items-center gap-2 rounded-lg text-xs font-medium text-[#858B98] hover:text-[#E45B64] hover:bg-[#E45B64]/10 transition-colors cursor-pointer ${
                isCompact ? 'p-2.5' : 'px-2.5 py-2'
              }`}
            >
              <LogOut className="h-4 w-4 shrink-0" />
              {!isCompact && <span className="whitespace-nowrap">Logout</span>}
            </button>
          </div>

          {/* Profile row */}
          <button
            type="button"
            onClick={() => {
              onSelectView('settings');
              if (isMobileDrawer) onCloseMobile();
            }}
            className={`w-full flex items-center gap-2.5 rounded-lg p-1.5 hover:bg-[#F7F8FA] dark:hover:bg-[#232732] transition-colors text-left cursor-pointer ${
              isCompact ? 'justify-center' : ''
            }`}
          >
            <div className="h-8 w-8 rounded-full overflow-hidden border border-[#E9EBF0] dark:border-[#272B36] bg-[#6C63FF]/10 text-[#6C63FF] dark:text-[#9385FF] flex items-center justify-center text-xs font-semibold shrink-0">
              {avatarUrl && !avatarFailed ? (
                <img
                  src={avatarUrl}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span>{initials}</span>
              )}
            </div>
            {!isCompact && (
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-[#17191F] dark:text-[#F4F5F7] truncate">
                  {displayName}
                </p>
                <p className="text-[11px] text-[#858B98] dark:text-[#9298A5] truncate">
                  {displayEmail}
                </p>
              </div>
            )}
          </button>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-[width] duration-200 ease-out h-screen sticky top-0 ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={onCloseMobile}
              className="fixed inset-0 bg-[#17191F]/40 dark:bg-black/60 backdrop-blur-[2px]"
            />
            <motion.aside
              initial={{ x: -272 }}
              animate={{ x: 0 }}
              exit={{ x: -272 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-68 max-w-[82vw] h-full shadow-xl"
            >
              {renderSidebarContent(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
