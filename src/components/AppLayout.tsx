import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, X } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { usePrayerSettings } from '@/lib/usePrayerSettings';

interface NavItem {
  to: string;
  iconSrc: string;
  label: string;
  end?: boolean;
  isDarkDefault?: boolean;
}

const WORKSPACE_NAV: NavItem[] = [
  { to: '/', iconSrc: '/assets/icons/overview.svg', label: 'Overview', end: true, isDarkDefault: true },
];

const WORSHIP_NAV: NavItem[] = [
  { to: '/qaza', iconSrc: '/assets/icons/qaza-salah.svg', label: 'Qaza Salah' },
  { to: '/tasbeeh', iconSrc: '/assets/icons/tasbeeh.svg', label: 'Tasbeeh' },
  { to: '/tahajjud', iconSrc: '/assets/icons/tahajjud.svg', label: 'Tahajjud' },
  { to: '/durood', iconSrc: '/assets/icons/durood.svg', label: 'Durood' },
  { to: '/surahs', iconSrc: '/assets/icons/surah-reminders.svg', label: 'Surah reminders' },
  { to: '/calendar', iconSrc: '/assets/icons/prayer-calendar.svg', label: 'Prayer calendar' },
  { to: '/motivation', iconSrc: '/assets/icons/daily-reminders.svg', label: 'Daily reminders' },
  { to: '/habits', iconSrc: '/assets/icons/habit-tracker.svg', label: 'Habit tracker' },
];

const PREFERENCES_NAV: NavItem[] = [
  { to: '/analytics', iconSrc: '/assets/icons/analytics.svg', label: 'Analytics' },
  { to: '/settings', iconSrc: '/assets/icons/settings.svg', label: 'Settings' },
];

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Overview',
  '/qaza': 'Qaza Salah',
  '/tasbeeh': 'Tasbeeh',
  '/tahajjud': 'Tahajjud',
  '/durood': 'Durood',
  '/motivation': 'Daily reminders',
  '/habits': 'Habit tracker',
  '/analytics': 'Analytics',
  '/settings': 'Settings',
  '/calendar': 'Prayer calendar',
  '/surahs': 'Surah reminders',
};

function SidebarNavItem({
  to,
  iconSrc,
  label,
  end,
  isDarkDefault,
  onClick,
}: NavItem & { onClick?: () => void }) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      className={({ isActive }) =>
        `group flex min-h-[44px] w-full items-center gap-[11px] rounded-full px-[14px] py-[8px] text-[13px] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.97] active:border-noor-olive active:bg-noor-olive active:text-noor-ink-primary ${
          isActive
            ? 'border border-noor-olive bg-noor-olive font-semibold text-noor-ink-primary shadow-[0_2px_8px_rgba(0,0,0,0.14)]'
            : 'border border-transparent font-medium text-noor-sidebar-muted hover:border-noor-amber-terracotta hover:bg-noor-amber-terracotta hover:text-noor-ink-primary hover:shadow-[0_4px_12px_rgba(253,167,105,0.25)]'
        }`
      }
    >
      {({ isActive }) => {
        const iconFilter = isDarkDefault
          ? isActive
            ? ''
            : 'brightness-0 invert-[0.88] group-hover:brightness-100 group-hover:invert-0 group-active:brightness-100 group-active:invert-0'
          : isActive
            ? 'brightness-[0.28]'
            : 'group-hover:brightness-[0.28] group-active:brightness-[0.28]';
        return (
          <>
            <img
              src={iconSrc}
              alt=""
              width={19}
              height={19}
              className={`h-[19px] w-[19px] shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-110 ${iconFilter}`}
            />
            <span className="flex-1 truncate leading-normal">{label}</span>
            {isActive && (
              <img
                src="/assets/icons/active-dot.svg"
                alt=""
                width={5}
                height={5}
                className="h-[5px] w-[5px] shrink-0"
              />
            )}
          </>
        );
      }}
    </NavLink>
  );
}

export function AppLayout() {
  const { signOut } = useAuth();
  const { settings, hasSavedLocation } = usePrayerSettings();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  async function handleSignOut() {
    await signOut();
    navigate('/auth');
  }

  const pageTitle = ROUTE_TITLES[location.pathname] ?? 'Overview';
  const locationLabel = hasSavedLocation
    ? `${settings.latitude.toFixed(2)}, ${settings.longitude.toFixed(2)}`
    : settings.timezone;

  return (
    <div className="min-h-screen bg-[#F4EFE1] text-[#473C33]">
      {/* Desktop Sidebar (240px) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[240px] flex-col justify-between border-r border-[#645447] bg-[#473C33] px-[20px] pb-[18px] pt-[24px] lg:flex">
        <div className="flex flex-col gap-[22px] overflow-y-auto no-scrollbar">
          {/* NOOR Identity */}
          <div className="flex items-center gap-[12px]">
            <img
              src="/assets/noor-brand-mark.svg"
              alt="NOOR"
              width={35}
              height={35}
              className="h-[35px] w-[35px] shrink-0"
            />
            <div className="flex flex-col gap-[3px]">
              <p className="font-fraunces text-[25px] font-bold leading-[29px] tracking-[4.8px] text-[#FEC868]">
                NOOR
              </p>
              <p className="text-[8.5px] font-semibold uppercase leading-normal tracking-[1.6px] text-[#E0D0BA]">
                WORSHIP JOURNAL
              </p>
            </div>
          </div>

          {/* Primary Navigation */}
          <nav className="flex flex-col gap-[2px]">
            <p className="pb-[6px] pl-[11px] text-[9.5px] font-semibold uppercase tracking-[1.5px] text-[#E0D0BA]">
              WORKSPACE
            </p>
            {WORKSPACE_NAV.map((item) => (
              <SidebarNavItem key={item.to} {...item} />
            ))}

            <p className="pb-[6px] pl-[11px] pt-[13px] text-[9.5px] font-semibold uppercase tracking-[1.5px] text-[#E0D0BA]">
              WORSHIP
            </p>
            {WORSHIP_NAV.map((item) => (
              <SidebarNavItem key={item.to} {...item} />
            ))}

            <p className="pb-[6px] pl-[11px] pt-[13px] text-[9.5px] font-semibold uppercase tracking-[1.5px] text-[#E0D0BA]">
              PREFERENCES
            </p>
            {PREFERENCES_NAV.map((item) => (
              <SidebarNavItem key={item.to} {...item} />
            ))}
          </nav>
        </div>

        {/* Private workspace status footer */}
        <div className="pt-4">
          <div className="mb-[11px] h-px w-full bg-noor-sidebar-border" />
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-[10px]">
              <div className="flex h-[35px] w-[35px] shrink-0 items-center justify-center rounded-[7px] bg-white/[0.06]">
                <img src="/assets/icons/lock.svg" alt="" width={17} height={17} className="h-[17px] w-[17px]" />
              </div>
              <div className="leading-tight">
                <p className="text-[12px] font-semibold text-noor-sidebar-light">Private workspace</p>
                <p className="mt-0.5 text-[10px] text-noor-sidebar-muted">Only visible to you</p>
              </div>
            </div>
            <button
              onClick={handleSignOut}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] text-noor-sidebar-muted transition-colors duration-150 hover:bg-white/[0.08] hover:text-noor-amber"
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-noor-border bg-noor-surface px-[20px] py-[10px] lg:hidden">
        <Link to="/" className="flex min-h-[44px] items-center gap-[9px]">
          <img
            src="/assets/noor-brand-mark.svg"
            alt="NOOR"
            width={25}
            height={25}
            className="h-[25px] w-[25px] shrink-0 brightness-[0.3] saturate-0"
          />
          <span className="font-fraunces text-[20px] font-bold leading-[23px] tracking-[4px] text-noor-ink-primary">
            NOOR
          </span>
        </Link>
        <button
          onClick={() => setMobileMenuOpen(true)}
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] border border-noor-border transition-colors duration-150 hover:bg-noor-card-hover"
          aria-label="Open menu"
        >
          <img src="/assets/icons/menu.svg" alt="" width={19} height={19} className="h-[19px] w-[19px]" />
        </button>
      </header>

      {/* Workspace Column */}
      <div className="min-h-screen lg:ml-[240px]">
        {/* Desktop 72px Top Bar */}
        <header className="hidden h-[72px] items-center gap-[12px] border-b border-noor-border bg-noor-surface px-[40px] py-[14px] lg:flex">
          <div className="flex flex-1 items-center gap-[10px] text-[12px]">
            <span className="text-noor-ink-secondary">Workspace</span>
            <span className="text-noor-ink-slash">/</span>
            <span className="font-medium text-noor-ink-primary">{pageTitle}</span>
          </div>
          <Link
            to="/settings"
            className="flex min-h-[44px] items-center gap-[6px] rounded-[8px] px-2 text-[12px] font-medium text-noor-ink-primary transition-colors duration-150 hover:bg-noor-card-hover hover:text-noor-ink-secondary"
          >
            <img src="/assets/icons/pin.svg" alt="" width={16} height={16} className="h-[16px] w-[16px]" />
            <span>{locationLabel}</span>
          </Link>
          <Link
            to="/settings"
            aria-label="Notification & reminder settings"
            className="flex h-[44px] w-[44px] items-center justify-center rounded-[8px] border border-noor-border transition-colors duration-150 hover:bg-noor-card-hover"
          >
            <img src="/assets/icons/bell.svg" alt="" width={16} height={16} className="h-[16px] w-[16px]" />
          </Link>
        </header>

        {/* Main Content */}
        <main className="px-[20px] py-[20px] lg:px-[36px] lg:py-[24px]">
          <div className="w-full">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            className="absolute inset-0 bg-[#473C33]/60 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close menu"
          />
          <div className="absolute right-0 top-0 flex h-full w-[min(86vw,300px)] flex-col justify-between border-l border-[#645447] bg-[#473C33] px-5 pb-8 pt-6 shadow-2xl">
            <div className="overflow-y-auto no-scrollbar">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <p className="font-fraunces text-[22px] font-bold tracking-[4px] text-[#FEC868]">NOOR</p>
                  <p className="mt-0.5 text-[9px] font-semibold uppercase tracking-[1.5px] text-[#E0D0BA]">
                    WORSHIP JOURNAL
                  </p>
                </div>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-[6px] border border-[#645447] p-2 text-[#E0D0BA]"
                  aria-label="Close menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="space-y-1">
                {[...WORKSPACE_NAV, ...WORSHIP_NAV, ...PREFERENCES_NAV].map((item) => (
                  <SidebarNavItem key={item.to} {...item} onClick={() => setMobileMenuOpen(false)} />
                ))}
                <div className="pt-2">
                  <NavLink
                    to="/calendar"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block rounded-[7px] px-[11px] py-2 text-[13px] font-medium text-[#E0D0BA] hover:bg-white/[0.06]"
                  >
                    Prayer calendar
                  </NavLink>
                  <NavLink
                    to="/surahs"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block rounded-[7px] px-[11px] py-2 text-[13px] font-medium text-[#E0D0BA] hover:bg-white/[0.06]"
                  >
                    Surah reminders
                  </NavLink>
                </div>
              </div>
            </div>
            <button
              onClick={handleSignOut}
              className="mt-6 flex w-full items-center gap-3 rounded-[7px] px-3 py-2.5 text-sm font-medium text-[#FEC868] hover:bg-white/5"
            >
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
