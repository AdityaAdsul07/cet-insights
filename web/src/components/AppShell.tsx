'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart3,
  BookOpenCheck,
  Clock3,
  LayoutDashboard,
  LogOut,
  Moon,
  Sun,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useTheme } from './ThemeProvider';
import { createClient } from '@/lib/supabase/client';
import { DEV_PREVIEW_COOKIE } from '@/lib/supabase/config';

interface AppShellProps {
  children: React.ReactNode;
  userEmail: string | null;
  isDevPreview: boolean;
}

const NAV_ITEMS = [
  { href: '/insights', label: 'Insights', icon: BarChart3 },
  { href: '/practice', label: 'Practice', icon: BookOpenCheck },
  { href: '/mock', label: 'Mock Test', icon: Clock3 },
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
];

export function AppShell({ children, userEmail, isDevPreview }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();

  async function handleSignOut() {
    if (isDevPreview) {
      document.cookie = `${DEV_PREVIEW_COOKIE}=; path=/; max-age=0`;
      router.push('/login');
      router.refresh();
      return;
    }
    const supabase = createClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    router.push('/login');
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-paper text-ink pb-20 md:pb-8">
      {/* Top editorial bar */}
      <header className="sticky top-0 z-30 border-b border-hairline bg-paper/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4 sm:px-8">
          <Link
            href="/insights"
            className="flex min-w-0 items-center gap-2.5 group"
            aria-label="CET Insight home"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink text-paper font-display text-sm font-bold tracking-tight transition-transform group-hover:-rotate-3">
              CI
            </span>
            <div className="leading-tight">
              <span className="font-display text-base font-bold tracking-tight">
                CET Insight
              </span>
              <span className="hidden sm:inline-block ml-2 rounded-full border border-hairline bg-muted-surface px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                MHT-CET
              </span>
            </div>
          </Link>

          {/* Desktop nav */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-1"
          >
            {NAV_ITEMS.map((item) => {
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                    active
                      ? 'text-ink'
                      : 'text-ink-muted hover:text-ink hover:bg-muted-surface/60'
                  }`}
                >
                  <Icon className="h-4 w-4" strokeWidth={active ? 2.2 : 1.8} />
                  <span>{item.label}</span>
                  {active && (
                    <motion.span
                      layoutId="desktop-nav-indicator"
                      className="absolute inset-x-2 -bottom-[9px] h-[2px] rounded-full bg-accent"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2">
            {isDevPreview && (
              <span className="hidden sm:inline-flex items-center rounded-full border border-accent/30 bg-accent-soft px-2.5 py-1 font-mono text-[11px] font-medium text-accent">
                Dev preview
              </span>
            )}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
              }
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-hairline bg-card text-ink-muted transition-colors hover:text-ink hover:border-ink/30"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
            <div className="hidden sm:flex items-center gap-2 pl-1">
              {userEmail && (
                <span className="max-w-[140px] truncate text-xs text-ink-muted">
                  {userEmail}
                </span>
              )}
              <button
                type="button"
                onClick={handleSignOut}
                aria-label="Sign out"
                className="flex h-9 items-center gap-1.5 rounded-lg border border-hairline bg-card px-2.5 text-xs font-medium text-ink-muted transition-colors hover:text-ink hover:border-ink/30"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Exit</span>
              </button>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Sign out"
              className="flex sm:hidden h-9 w-9 items-center justify-center rounded-lg border border-hairline bg-card text-ink-muted"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main page container */}
      <main className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-8 sm:py-7">
        {children}
      </main>

      {/* Mobile bottom thumb bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-hairline bg-card/95 backdrop-blur-md md:hidden"
      >
        <div className="grid grid-cols-4 h-16">
          {NAV_ITEMS.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                  active ? 'text-accent' : 'text-ink-muted'
                }`}
              >
                {active && (
                  <span className="absolute top-0 h-0.5 w-8 rounded-full bg-accent" />
                )}
                <Icon className="h-5 w-5" strokeWidth={active ? 2.2 : 1.8} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
