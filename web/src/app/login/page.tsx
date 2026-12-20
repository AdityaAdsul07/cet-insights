'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { ArrowRight, CheckCircle2, Lock, Mail, Moon, Sun } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { DEV_PREVIEW_COOKIE, isSupabaseConfigured } from '@/lib/supabase/config';
import { useTheme } from '@/components/ThemeProvider';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next') ?? '/insights';
  const callbackError = searchParams.get('error');
  const { theme, toggleTheme } = useTheme();

  const supabaseReady = isSupabaseConfigured();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(
    callbackError ? 'Google sign-in did not finish. Try again.' : null
  );
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const supabase = createClient();
    if (!supabase) {
      setErrorMsg('Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local first, or use Dev Preview below.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) {
          setErrorMsg(error.message);
          return;
        }
        router.push(nextPath);
        router.refresh();
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
          },
        });
        if (error) {
          setErrorMsg(error.message);
          return;
        }
        if (data.session) {
          router.push(nextPath);
          router.refresh();
        } else {
          setInfoMsg('Check your inbox to confirm your email, then sign in.');
        }
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    setErrorMsg(null);
    const supabase = createClient();
    if (!supabase) {
      setErrorMsg('Configure Supabase keys in .env.local to enable Google OAuth.');
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
      },
    });
    if (error) {
      setErrorMsg(error.message);
      setLoading(false);
    }
  }

  function handleEnterDevPreview() {
    document.cookie = `${DEV_PREVIEW_COOKIE}=1; path=/; max-age=604800; SameSite=Lax`;
    window.location.assign(nextPath);
  }

  return (
    <div className="min-h-screen w-full bg-paper text-ink flex flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 sm:px-8">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ink text-paper font-display text-sm font-bold">
            CI
          </span>
          <span className="font-display text-base font-bold tracking-tight truncate">
            CET Insight
          </span>
        </div>
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle colour theme"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-hairline bg-card text-ink-muted hover:text-ink"
        >
          {theme === 'dark' ? (
            <Sun className="h-4 w-4" />
          ) : (
            <Moon className="h-4 w-4" />
          )}
        </button>
      </header>

      <main className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 items-center gap-8 px-4 py-6 sm:px-8 lg:grid-cols-12 lg:gap-12">
        {/* Left editorial column */}
        <section className="min-w-0 lg:col-span-7 space-y-5 sm:space-y-6">
          <div className="inline-flex max-w-full flex-wrap items-center gap-2 rounded-full border border-hairline bg-card px-3 py-1 font-mono text-xs text-ink-muted">
            <span className="h-2 w-2 shrink-0 rounded-full bg-accent" />
            <span className="break-words">MHT-CET Engineering Prep · PCM</span>
          </div>

          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight leading-[1.08] break-words">
            Know which chapters carry the paper before you solve a single page.
          </h1>

          <p className="max-w-xl text-sm sm:text-base text-ink-muted leading-relaxed break-words">
            Real 2025 &amp; 2026 shift weightage, timed chapter drills, full
            CET mock tests without negative marking, and honest accuracy rules
            that only flag a chapter once you have solved 10+ questions.
          </p>

          <div className="grid grid-cols-1 min-[360px]:grid-cols-3 gap-2.5 sm:gap-3 pt-2 w-full max-w-lg">
            <div className="min-w-0 rounded-xl border border-hairline bg-card p-3 sm:p-3.5">
              <div className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-cobalt">
                600
              </div>
              <div className="mt-1 text-[11px] sm:text-xs text-ink-muted break-words">
                PYQs mapped
              </div>
            </div>
            <div className="min-w-0 rounded-xl border border-hairline bg-card p-3 sm:p-3.5">
              <div className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-teal">
                77
              </div>
              <div className="mt-1 text-[11px] sm:text-xs text-ink-muted break-words">
                PCM chapters
              </div>
            </div>
            <div className="min-w-0 rounded-xl border border-hairline bg-card p-3 sm:p-3.5">
              <div className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-ochre">
                0
              </div>
              <div className="mt-1 text-[11px] sm:text-xs text-ink-muted break-words">
                Negative marks
              </div>
            </div>
          </div>
        </section>

        {/* Right auth card */}
        <section className="min-w-0 lg:col-span-5">
          <div className="w-full rounded-2xl border border-hairline bg-card p-5 sm:p-7 shadow-sm">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-hairline pb-4">
              <div className="min-w-0">
                <h2 className="font-display text-xl font-bold break-words">
                  {mode === 'signin' ? 'Sign in' : 'Create your account'}
                </h2>
                <p className="text-xs text-ink-muted mt-0.5 break-words">
                  Your attempts and chapter stats stay private to you.
                </p>
              </div>
              <div className="inline-flex shrink-0 self-start sm:self-auto rounded-lg bg-muted-surface p-0.5 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setErrorMsg(null);
                  }}
                  className={`whitespace-nowrap rounded-md px-2.5 py-1 transition-colors ${
                    mode === 'signin'
                      ? 'bg-card text-ink shadow-xs'
                      : 'text-ink-muted'
                  }`}
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setErrorMsg(null);
                  }}
                  className={`whitespace-nowrap rounded-md px-2.5 py-1 transition-colors ${
                    mode === 'signup'
                      ? 'bg-card text-ink shadow-xs'
                      : 'text-ink-muted'
                  }`}
                >
                  Sign up
                </button>
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300"
              >
                {errorMsg}
              </div>
            )}

            {infoMsg && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-800 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{infoMsg}</span>
              </div>
            )}

            <form onSubmit={handleEmailSubmit} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-xs font-semibold text-ink mb-1.5"
                >
                  Email address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                  <input
                    id="auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="aarav.patil@example.com"
                    className="w-full rounded-xl border border-hairline bg-paper py-2.5 pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted/60 focus:border-accent"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-semibold text-ink mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                  <input
                    id="auth-password"
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full rounded-xl border border-hairline bg-paper py-2.5 pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted/60 focus:border-accent"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-60"
              >
                <span>
                  {loading
                    ? 'Working...'
                    : mode === 'signin'
                      ? 'Continue with email'
                      : 'Create account'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-hairline" />
              <span className="font-mono text-[11px] uppercase text-ink-muted">
                or
              </span>
              <div className="h-px flex-1 bg-hairline" />
            </div>

            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={loading}
              className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-hairline bg-paper px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:border-ink/30 disabled:opacity-60"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#EA4335"
                  d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.8-5.4 3.8-3.2 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.3 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>

            {!supabaseReady && (
              <div className="mt-5 rounded-xl border border-dashed border-accent/40 bg-accent-soft p-4">
                <p className="text-xs font-semibold text-ink">
                  Local Dev Preview (Supabase keys not set yet)
                </p>
                <p className="mt-1 text-xs text-ink-muted leading-relaxed">
                  No <code className="font-mono">.env.local</code> detected. You
                  can explore all 600 PYQ stats, sample quizzes, and local
                  progress right now.
                </p>
                <button
                  type="button"
                  onClick={handleEnterDevPreview}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-ink px-3.5 py-2 text-xs font-semibold text-paper transition-opacity hover:opacity-90"
                >
                  <span>Open Dev Preview</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-paper" />}>
      <LoginForm />
    </Suspense>
  );
}
