import React, { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, Outlet as RouterOutlet, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Bell,
  BookOpen,
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FileSpreadsheet,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  ShieldCheck,
  Sliders,
  Sparkles,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BrandLogo } from '../ui/BrandLogo';
import { Button, Modal } from '../ui';
import { FloatingAIAssistant } from '../ai/FloatingAIAssistant';

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  roles: Array<'student' | 'canteen_manager' | 'franchise_owner' | 'platform_admin'>;
}

const NAV_ITEMS: NavItem[] = [
  {
    to: '/app/student',
    label: 'Student Live View',
    icon: <Users className="h-4 w-4" />,
    roles: ['student', 'platform_admin'],
  },
  {
    to: '/app/manager',
    label: 'Canteen Control',
    icon: <LayoutDashboard className="h-4 w-4" />,
    roles: ['canteen_manager', 'franchise_owner'],
  },
  {
    to: '/app/franchise',
    label: 'Franchise Hub',
    icon: <Building2 className="h-4 w-4" />,
    roles: ['franchise_owner'],
  },
  {
    to: '/app/admin',
    label: 'Platform Governance',
    icon: <ShieldCheck className="h-4 w-4" />,
    roles: ['platform_admin'],
  },
  {
    to: '/app/ai',
    label: 'QueueWise AI',
    icon: <Sparkles className="h-4 w-4" />,
    roles: ['canteen_manager', 'franchise_owner', 'platform_admin'],
  },
  {
    to: '/app/observations',
    label: 'Observations',
    icon: <ClipboardList className="h-4 w-4" />,
    roles: ['canteen_manager', 'franchise_owner', 'platform_admin'],
  },
  {
    to: '/app/analytics',
    label: 'Analytics & Forecast',
    icon: <BarChart3 className="h-4 w-4" />,
    roles: ['canteen_manager', 'franchise_owner', 'platform_admin'],
  },
  {
    to: '/app/simulator',
    label: 'Queue Simulator',
    icon: <Sliders className="h-4 w-4" />,
    roles: ['student', 'canteen_manager', 'franchise_owner', 'platform_admin'],
  },
  {
    to: '/app/academic',
    label: 'Algorithm & IPS Mode',
    icon: <BookOpen className="h-4 w-4" />,
    roles: ['student', 'canteen_manager', 'franchise_owner', 'platform_admin'],
  },
  {
    to: '/app/reports',
    label: 'Reports & Export',
    icon: <FileSpreadsheet className="h-4 w-4" />,
    roles: ['canteen_manager', 'franchise_owner', 'platform_admin'],
  },
  {
    to: '/app/notifications',
    label: 'Notifications',
    icon: <Bell className="h-4 w-4" />,
    roles: ['student', 'canteen_manager', 'franchise_owner', 'platform_admin'],
  },
  {
    to: '/app/settings',
    label: 'Settings',
    icon: <Settings className="h-4 w-4" />,
    roles: ['student', 'canteen_manager', 'franchise_owner', 'platform_admin'],
  },
];

export const AppShell: React.FC = () => {
  const {
    currentUser,
    organizations,
    authorizedOutlets,
    activeOutlet,
    setActiveOutletId,
    notifications,
    theme,
    toggleTheme,
    signOut,
    isDemoMode,
  } = useApp();

  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [signOutModal, setSignOutModal] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const visibleNav = useMemo(
    () => NAV_ITEMS.filter((item) => currentUser && item.roles.includes(currentUser.role)),
    [currentUser]
  );

  const unreadCount = useMemo(
    () =>
      notifications.filter(
        (n) =>
          !n.isRead &&
          (!n.organizationId ||
            currentUser?.role === 'platform_admin' ||
            n.organizationId === currentUser?.organizationId)
      ).length,
    [notifications, currentUser]
  );

  const userOrg = organizations.find((o) => o.id === currentUser?.organizationId);

  const filteredSearchItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const pages = visibleNav.map((n) => ({
      title: n.label,
      subtitle: 'Navigate to page',
      action: () => {
        navigate(n.to);
        setSearchOpen(false);
      },
    }));
    const branches = authorizedOutlets.map((o) => ({
      title: o.name,
      subtitle: `Switch active branch · ${o.locationLabel}`,
      action: () => {
        setActiveOutletId(o.id);
        setSearchOpen(false);
      },
    }));
    const combined = [...pages, ...branches];
    if (!q) return combined.slice(0, 8);
    return combined.filter(
      (i) => i.title.toLowerCase().includes(q) || i.subtitle.toLowerCase().includes(q)
    );
  }, [searchQuery, visibleNav, authorizedOutlets, navigate, setActiveOutletId]);

  const handleConfirmSignOut = async () => {
    await signOut();
    setSignOutModal(false);
    navigate('/');
  };

  return (
    <div className="flex min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Desktop Sidebar */}
      <aside
        className={`no-print hidden lg:flex flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] transition-all duration-200 ${
          collapsed ? 'w-[74px]' : 'w-64'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-[var(--border-subtle)] px-4">
          <Link to="/" className="overflow-hidden">
            <BrandLogo size={32} showWordmark={!collapsed} />
          </Link>
          <button
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Main navigation">
          {visibleNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'border border-cyan-400/30 bg-cyan-500/12 text-cyan-400'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                }`
              }
            >
              <span className="shrink-0">{item.icon}</span>
              {!collapsed && <span className="truncate">{item.label}</span>}
              {!collapsed && item.to === '/app/notifications' && unreadCount > 0 && (
                <span className="ml-auto rounded-full bg-rose-500 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        {!collapsed && (
          <div className="border-t border-[var(--border-subtle)] p-3">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs">
              <div className="flex items-center gap-2 text-cyan-400">
                <Activity className="h-3.5 w-3.5" />
                <span className="font-semibold">
                  {isDemoMode ? 'Classroom Demo Mode' : 'Supabase Live Mode'}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                {userOrg ? userOrg.name : 'Campus Public Directory'}
              </p>
            </div>
          </div>
        )}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-72 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <div className="mb-4 flex items-center justify-between">
              <BrandLogo size={30} />
              <button
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-[var(--text-muted)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto">
              {visibleNav.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${
                      isActive
                        ? 'border border-cyan-400/30 bg-cyan-500/12 text-cyan-400'
                        : 'text-[var(--text-secondary)]'
                    }`
                  }
                >
                  {item.icon}
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-glass)] px-4 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="rounded-xl border border-[var(--border-subtle)] p-2 text-[var(--text-secondary)] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            <button
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-muted)] transition hover:border-cyan-400/40 cursor-pointer"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Search pages or branches...</span>
              <kbd className="hidden md:inline rounded border border-[var(--border-subtle)] px-1.5 py-0.5 font-mono-num text-[10px]">
                Ctrl K
              </kbd>
            </button>

            {authorizedOutlets.length > 0 && currentUser?.role !== 'student' && (
              <div className="hidden md:flex items-center gap-2">
                <span className="text-[11px] text-[var(--text-muted)]">Branch:</span>
                <select
                  aria-label="Switch active canteen branch"
                  value={activeOutlet?.id || ''}
                  onChange={(e) => setActiveOutletId(e.target.value)}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] focus:border-cyan-400/60 focus:outline-none"
                >
                  {authorizedOutlets.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              aria-label="Toggle dark or light theme"
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 text-[var(--text-secondary)] hover:border-cyan-400/40 hover:text-[var(--text-primary)] cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <Link
              to="/app/notifications"
              aria-label="Notifications"
              className="relative rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 text-[var(--text-secondary)] hover:border-cyan-400/40 hover:text-[var(--text-primary)]"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 font-mono-num text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </Link>

            {/* User Profile Menu */}
            <div className="relative">
              <button
                onClick={() => setProfileMenuOpen((o) => !o)}
                className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-left transition hover:border-cyan-400/40 cursor-pointer"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-400/30 to-violet-500/30 font-mono-num text-xs font-bold text-cyan-300">
                  {currentUser?.fullName.slice(0, 2).toUpperCase() || 'QW'}
                </div>
                <div className="hidden sm:block leading-tight">
                  <p className="max-w-[130px] truncate text-xs font-semibold text-[var(--text-primary)]">
                    {currentUser?.fullName}
                  </p>
                  <p className="text-[10px] uppercase tracking-wider text-cyan-400">
                    {currentUser?.role.replace('_', ' ')}
                  </p>
                </div>
                <ChevronDown className="h-3.5 w-3.5 text-[var(--text-muted)]" />
              </button>

              {profileMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setProfileMenuOpen(false)}
                  />
                  <div className="absolute right-0 z-40 mt-2 w-64 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2 shadow-2xl">
                    <div className="border-b border-[var(--border-subtle)] px-3 py-2.5">
                      <p className="text-xs font-semibold text-[var(--text-primary)]">
                        {currentUser?.fullName}
                      </p>
                      <p className="truncate text-[11px] text-[var(--text-muted)]">
                        {currentUser?.email}
                      </p>
                      {userOrg && (
                        <p className="mt-1 text-[11px] text-cyan-400">{userOrg.name}</p>
                      )}
                    </div>
                    <div className="py-1 text-xs">
                      <button
                        onClick={() => {
                          setProfileMenuOpen(false);
                          navigate('/app/settings');
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        <Settings className="h-3.5 w-3.5" /> Account Settings
                      </button>
                      <button
                        onClick={() => {
                          setProfileMenuOpen(false);
                          navigate('/app/settings?tab=organization');
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        <Building2 className="h-3.5 w-3.5" /> Organization Details
                      </button>
                      {authorizedOutlets.length > 1 && (
                        <button
                          onClick={() => {
                            setProfileMenuOpen(false);
                            setSearchOpen(true);
                          }}
                          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
                        >
                          <Sliders className="h-3.5 w-3.5" /> Switch Branch
                        </button>
                      )}
                      <button
                        onClick={() => {
                          setProfileMenuOpen(false);
                          navigate('/app/settings?tab=support');
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        <HelpCircle className="h-3.5 w-3.5" /> Help & Support
                      </button>
                    </div>
                    <div className="border-t border-[var(--border-subtle)] pt-1">
                      <button
                        onClick={() => {
                          setProfileMenuOpen(false);
                          setSignOutModal(true);
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                      >
                        <LogOut className="h-3.5 w-3.5" /> Sign Out
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">
            <RouterOutlet />
          </div>
        </main>
      </div>

      <FloatingAIAssistant />

      {/* Search Palette Modal */}
      <Modal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        title="Quick Navigation & Branch Switcher"
        subtitle="Jump to any dashboard module or switch active outlet"
      >
        <input
          autoFocus
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Type a page name or canteen branch..."
          className="mb-3 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-cyan-400/60 focus:outline-none"
        />
        <div className="space-y-1.5">
          {filteredSearchItems.map((item, i) => (
            <button
              key={i}
              onClick={item.action}
              className="flex w-full items-center justify-between rounded-xl border border-transparent px-3 py-2.5 text-left transition hover:border-cyan-400/30 hover:bg-[var(--bg-elevated)] cursor-pointer"
            >
              <div>
                <p className="text-sm font-medium text-[var(--text-primary)]">{item.title}</p>
                <p className="text-xs text-[var(--text-muted)]">{item.subtitle}</p>
              </div>
              <ChevronRight className="h-4 w-4 text-[var(--text-muted)]" />
            </button>
          ))}
        </div>
      </Modal>

      {/* Sign Out Confirmation Modal */}
      <Modal
        open={signOutModal}
        onClose={() => setSignOutModal(false)}
        title="Confirm Sign Out"
        subtitle="Your session will be closed safely."
      >
        <p className="mb-5 text-sm text-[var(--text-secondary)]">
          Sign out from <span className="font-semibold text-[var(--text-primary)]">{currentUser?.email}</span>?
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setSignOutModal(false)}>
            Stay Signed In
          </Button>
          <Button variant="danger" onClick={handleConfirmSignOut}>
            Sign Out
          </Button>
        </div>
      </Modal>
    </div>
  );
};
