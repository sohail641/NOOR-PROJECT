import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  CalendarClock,
  CheckSquare,
  CircleDot,
  HeartHandshake,
  LayoutDashboard,
  LogOut,
  Menu,
  MoonStar,
  Quote,
  Settings,
  X,
} from 'lucide-react';
import { useAuth } from '@/lib/auth';

const PRIMARY_NAV = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard', end: true },
  { to: '/qaza', icon: CalendarClock, label: 'Qaza' },
  { to: '/tasbeeh', icon: CircleDot, label: 'Tasbeeh' },
  { to: '/durood', icon: HeartHandshake, label: 'Durood' },
  { to: '/tahajjud', icon: MoonStar, label: 'Tahajjud' },
];

const SECONDARY_NAV = [
  { to: '/surahs', icon: BookOpen, label: 'Surah reading' },
  { to: '/habits', icon: CheckSquare, label: 'Islamic habits' },
  { to: '/motivation', icon: Quote, label: 'Daily reminders' },
  { to: '/analytics', icon: BarChart3, label: 'Analytics' },
  { to: '/calendar', icon: CalendarClock, label: 'Prayer calendar' },
];

function NavigationLink({
  to,
  icon: Icon,
  label,
  end,
  compact = false,
  onClick,
}: {
  to: string;
  icon: typeof LayoutDashboard;
  label: string;
  end?: boolean;
  compact?: boolean;
  onClick?: () => void;
}) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      className={({ isActive }) =>
        `group flex items-center gap-3 rounded-xl font-medium transition-all duration-200 ${
          compact ? 'flex-col gap-1 px-2 py-1.5 text-[10px]' : 'px-3.5 py-2.5 text-sm'
        } ${
          isActive
            ? compact
              ? 'text-noor-gold-light'
              : 'bg-noor-gold/10 text-noor-gold-light shadow-[inset_2px_0_0_#C6A15B]'
            : compact
              ? 'text-noor-ink-secondary hover:text-noor-ink-primary'
              : 'text-noor-ink-secondary hover:bg-white/[0.04] hover:text-noor-ink-primary'
        }`
      }
    >
      <Icon className={compact ? 'h-5 w-5' : 'h-[17px] w-[17px]'} />
      <span>{label}</span>
    </NavLink>
  );
}

export function AppLayout() {
  const { session, signOut } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  async function handleSignOut() {
    await signOut();
    navigate('/auth');
  }

  const email = session?.user?.email ?? '';
  const initials = email.slice(0, 1).toUpperCase() || 'N';

  return (
    <div className="min-h-screen bg-noor-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[252px] flex-col border-r border-noor-border/80 bg-noor-surface/90 px-3 backdrop-blur-xl lg:flex">
        <div className="flex items-center gap-3 px-3 pb-5 pt-7">
          <div className="relative flex h-10 w-10 items-center justify-center rounded-full border border-noor-gold/40 bg-noor-card shadow-gold-sm">
            <MoonStar className="h-[18px] w-[18px] text-noor-gold" />
            <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-noor-gold-light" />
          </div>
          <div>
            <p className="text-lg font-extrabold tracking-[0.22em] gold-gradient-text">NOOR</p>
            <p className="text-[9px] uppercase tracking-[0.18em] text-noor-ink-secondary">Personal companion</p>
          </div>
        </div>

        <div className="mx-3 mb-5 rounded-xl border border-noor-gold/15 bg-gradient-to-br from-noor-gold/[0.08] to-transparent px-3 py-2.5">
          <p className="text-[10px] uppercase tracking-[0.15em] text-noor-gold/80">Your private space</p>
          <p className="mt-1 text-xs leading-relaxed text-noor-ink-secondary">A little consistency, every day.</p>
        </div>

        <nav className="flex-1 overflow-y-auto px-1 no-scrollbar">
          <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-noor-ink-secondary/60">Worship</p>
          <div className="space-y-1">
            {PRIMARY_NAV.map((item) => <NavigationLink key={item.to} {...item} />)}
          </div>
          <p className="mb-2 mt-7 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-noor-ink-secondary/60">Reflect</p>
          <div className="space-y-1">
            {SECONDARY_NAV.map((item) => <NavigationLink key={item.to} {...item} />)}
          </div>
          <p className="mb-2 mt-7 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-noor-ink-secondary/60">Account</p>
          <NavigationLink to="/settings" icon={Settings} label="Settings" />
        </nav>

        <div className="mt-4 border-t border-noor-border/80 px-1 pb-3 pt-4">
          <div className="flex items-center gap-3 rounded-xl px-3 py-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-noor-gold/15 text-xs font-bold text-noor-gold-light">{initials}</span>
            <p className="min-w-0 flex-1 truncate text-xs text-noor-ink-secondary">{email}</p>
            <button onClick={handleSignOut} className="text-noor-ink-secondary transition-colors hover:text-noor-error" aria-label="Sign out">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      <main className="min-h-screen px-4 pb-28 pt-5 sm:px-6 lg:ml-[252px] lg:px-10 lg:pb-10 lg:pt-8">
        <div className="mx-auto max-w-[1180px]">
          <div className="mb-5 flex items-center justify-between lg:hidden">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full border border-noor-gold/35 bg-noor-card">
                <MoonStar className="h-4 w-4 text-noor-gold" />
              </div>
              <span className="text-base font-extrabold tracking-[0.2em] gold-gradient-text">NOOR</span>
            </div>
            <button onClick={() => setMobileMenuOpen(true)} className="rounded-xl border border-noor-border bg-noor-card p-2 text-noor-ink-secondary" aria-label="Open menu">
              <Menu className="h-5 w-5" />
            </button>
          </div>
          <Outlet />
        </div>
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-noor-border/80 bg-noor-surface/95 px-2 pb-[max(8px,env(safe-area-inset-bottom))] pt-2 backdrop-blur-xl lg:hidden">
        <div className="flex justify-around">
          {[
            ...PRIMARY_NAV.slice(0, 3),
            { to: '/habits', icon: CheckSquare, label: 'Habits' },
            { to: '/settings', icon: Settings, label: 'More' },
          ].map((item) => <NavigationLink key={item.to} {...item} compact />)}
        </div>
      </nav>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)} aria-label="Close menu" />
          <div className="absolute right-0 top-0 h-full w-[min(86vw,340px)] border-l border-noor-border bg-noor-surface px-5 pb-8 pt-6 shadow-2xl">
            <div className="mb-8 flex items-center justify-between">
              <div>
                <p className="text-lg font-extrabold tracking-[0.2em] gold-gradient-text">NOOR</p>
                <p className="mt-1 text-xs text-noor-ink-secondary">Explore your practice</p>
              </div>
              <button onClick={() => setMobileMenuOpen(false)} className="rounded-xl border border-noor-border p-2 text-noor-ink-secondary" aria-label="Close menu">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-1">
              {SECONDARY_NAV.map((item) => <NavigationLink key={item.to} {...item} onClick={() => setMobileMenuOpen(false)} />)}
              <NavigationLink to="/settings" icon={Settings} label="Settings" onClick={() => setMobileMenuOpen(false)} />
            </div>
            <button onClick={handleSignOut} className="mt-8 flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-noor-error/80 hover:bg-noor-error/10">
              <LogOut className="h-[17px] w-[17px]" /> Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
