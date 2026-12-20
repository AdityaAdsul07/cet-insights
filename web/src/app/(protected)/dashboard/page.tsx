'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  Compass,
  Flame,
  History,
  RotateCcw,
  Sparkles,
  Target,
} from 'lucide-react';
import {
  MIN_VALID_ATTEMPT_SEC,
  SUBJECTS,
  SUBJECT_META,
} from '@/lib/constants';
import { fetchDashboardData, type DashboardPayload } from '@/lib/data-service';
import {
  clearLocalHistory,
  computeLocalChapterStats,
  seedSampleDevAttempts,
} from '@/lib/local-store';
import { buildSmartSuggestions } from '@/lib/suggestions';
import type { QuestionRow, Subject } from '@/types/database';
import { CountUpNumber } from '@/components/CountUpNumber';
import { ChartCardSkeleton, StatStripSkeleton } from '@/components/Skeletons';
import {
  ActivityCalendar,
  ProgressLineChart,
  type DailyProgressPoint,
} from '@/components/dashboard/DashboardCharts';

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<DashboardPayload | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const payload = await fetchDashboardData();
      setData(payload);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function handleSeedHistory() {
    seedSampleDevAttempts();
    load();
  }

  function handleClearHistory() {
    clearLocalHistory();
    load();
  }

  const derived = useMemo(() => {
    if (!data) return null;
    const { attempts, weightage, questionsById } = data;

    // Ignore quiz attempts under 5 seconds (rushed/accidental clicks)
    // when computing accuracy, average time, and chapter stats on the Dashboard.
    const validAttempts = attempts.filter(
      (a) =>
        a.time_taken_sec === null ||
        a.time_taken_sec >= MIN_VALID_ATTEMPT_SEC
    );
    const ignoredFastCount = attempts.length - validAttempts.length;

    const qLookup = new Map<string, QuestionRow>(Object.entries(questionsById));
    const effectiveChapterStats =
      attempts.length > 0
        ? computeLocalChapterStats(validAttempts, qLookup)
        : data.chapterStats;

    const totalAttempted = validAttempts.length;
    const totalCorrect = validAttempts.filter((a) => a.is_correct).length;
    const overallAccuracy =
      totalAttempted > 0
        ? Math.round((totalCorrect / totalAttempted) * 1000) / 10
        : 0;

    const timed = validAttempts.filter(
      (a) => typeof a.time_taken_sec === 'number'
    );
    const avgTimeSec =
      timed.length > 0
        ? Math.round(
            timed.reduce((s, a) => s + (a.time_taken_sec ?? 0), 0) /
              timed.length
          )
        : 0;

    // Subject accuracy
    const subjectStats = SUBJECTS.map((sub) => {
      const matching = effectiveChapterStats.filter((c) => c.subject === sub);
      const att = matching.reduce((s, c) => s + c.attempted, 0);
      const cor = matching.reduce((s, c) => s + c.correct, 0);
      const pct = att > 0 ? Math.round((cor / att) * 1000) / 10 : 0;
      return { subject: sub as Subject, attempted: att, correct: cor, pct };
    });

    // Weak chapters (>= 10 attempts & < 50% accuracy)
    const weakChapters = effectiveChapterStats
      .filter((c) => c.attempted >= 10 && c.accuracy_pct < 50)
      .sort((a, b) => a.accuracy_pct - b.accuracy_pct);

    // Daily progress + activity calendar
    const byDate = new Map<string, { attempted: number; correct: number }>();
    const countsByDate: Record<string, number> = {};

    for (const a of validAttempts) {
      const iso = a.created_at.slice(0, 10);
      countsByDate[iso] = (countsByDate[iso] ?? 0) + 1;
      const entry = byDate.get(iso) ?? { attempted: 0, correct: 0 };
      entry.attempted += 1;
      if (a.is_correct) entry.correct += 1;
      byDate.set(iso, entry);
    }

    const dailyProgress: DailyProgressPoint[] = Array.from(byDate.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-14)
      .map(([iso, val]) => ({
        date: iso,
        label: new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
        }),
        attempted: val.attempted,
        correct: val.correct,
        accuracyPct:
          val.attempted > 0
            ? Math.round((val.correct / val.attempted) * 1000) / 10
            : 0,
      }));

    // Streak calculation (consecutive days ending today or yesterday)
    let streak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayIso = today.toISOString().slice(0, 10);
    const startOffset = countsByDate[todayIso] ? 0 : 1;

    for (let i = startOffset; i < 365; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      if (countsByDate[iso]) {
        streak += 1;
      } else {
        break;
      }
    }

    const suggestions = buildSmartSuggestions(effectiveChapterStats, weightage);

    // Recent tests summary
    const recentTests = data.tests.slice(0, 5).map((t) => {
      const testAttempts = attempts.filter((a) => a.test_id === t.id);
      const score = testAttempts.reduce((sum, a) => {
        if (!a.is_correct) return sum;
        return sum + (questionsById[a.q_id]?.marks ?? 1);
      }, 0);
      const maxScore = testAttempts.reduce(
        (sum, a) => sum + (questionsById[a.q_id]?.marks ?? 1),
        0
      );
      return { test: t, count: testAttempts.length, score, maxScore };
    });

    return {
      totalAttempted,
      totalCorrect,
      ignoredFastCount,
      overallAccuracy,
      avgTimeSec,
      streak,
      subjectStats,
      effectiveChapterStats,
      weakChapters,
      dailyProgress,
      countsByDate,
      suggestions,
      recentTests,
    };
  }, [data]);

  if (loading) {
    return (
      <div className="space-y-5">
        <ChartCardSkeleton heightClass="h-36" />
        <StatStripSkeleton />
        <ChartCardSkeleton heightClass="h-64" />
      </div>
    );
  }

  if (error || !derived || !data) {
    return (
      <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-700 dark:text-rose-300">
        {error ?? 'Could not load dashboard.'}
      </div>
    );
  }

  const weakSuggestions = derived.suggestions.filter(
    (s) => s.kind !== 'high_weightage_untested'
  );
  const topSuggestions = derived.suggestions.slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-hairline pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            Your CET Progress
          </h1>
          <p className="text-sm text-ink-muted mt-1 break-words">
            Chapters are only flagged as weak once you hit 10+ attempts.
            Attempts under {MIN_VALID_ATTEMPT_SEC}s are ignored in accuracy and
            average time
            {derived.ignoredFastCount > 0
              ? ` (${derived.ignoredFastCount} excluded)`
              : '.'}
          </p>
        </div>

        {data.isLocalMode && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSeedHistory}
              className="inline-flex items-center gap-1.5 rounded-xl border border-hairline bg-card px-3 py-2 text-xs font-semibold text-ink hover:border-accent"
            >
              <Sparkles className="h-3.5 w-3.5 text-accent" />
              <span>Load sample 54-Q history</span>
            </button>
            {derived.totalAttempted > 0 && (
              <button
                type="button"
                onClick={handleClearHistory}
                className="inline-flex items-center gap-1.5 rounded-xl border border-hairline bg-card px-3 py-2 text-xs font-medium text-ink-muted hover:text-ink"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Clear</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* TOP CARD: Smart Suggestions */}
      <section
        aria-label="Smart study suggestions"
        className="rounded-2xl border border-accent/30 bg-card p-5 sm:p-6 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-soft text-accent">
              <Compass className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold">
                What to practise next
              </h2>
              <p className="text-xs text-ink-muted">
                Rule-based focus picks: ≥ 10 attempts &amp; &lt; 50% accuracy,
                plus high-weightage PYQ gaps
              </p>
            </div>
          </div>

          {weakSuggestions.length > 0 && (
            <span className="rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-rose-700 dark:text-rose-300">
              {weakSuggestions.length} weak chapter
              {weakSuggestions.length > 1 ? 's' : ''} flagged
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {topSuggestions.map((item) => {
            const isWeak = item.kind !== 'high_weightage_untested';
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-xl border border-hairline bg-paper p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                        SUBJECT_META[item.subject].softBg
                      }`}
                    >
                      {item.subject}
                    </span>
                    {isWeak ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                        <AlertCircle className="h-3 w-3" />
                        Needs work
                      </span>
                    ) : (
                      <span className="text-[11px] font-mono text-ink-muted">
                        High weightage
                      </span>
                    )}
                  </div>
                  <p className="mt-2.5 text-sm font-semibold leading-snug text-ink">
                    {item.headline}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                    {item.detail}
                  </p>
                </div>

                <Link
                  href={`/practice?subject=${encodeURIComponent(
                    item.subject
                  )}&chapter=${encodeURIComponent(item.chapter)}&count=10`}
                  className="mt-4 inline-flex items-center justify-between rounded-lg border border-hairline bg-card px-3 py-2 text-xs font-semibold text-ink hover:border-accent hover:text-accent transition-colors"
                >
                  <span>Practise 10 Qs</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {/* Top Metrics Strip */}
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        <div className="rounded-2xl border border-hairline bg-card p-4 sm:p-5">
          <div className="text-xs text-ink-muted">Questions Solved</div>
          <div className="mt-2 font-display text-3xl sm:text-4xl font-bold">
            <CountUpNumber value={derived.totalAttempted} />
          </div>
          <div className="mt-1 text-[11px] text-ink-muted">
            {derived.totalCorrect} answered correctly
          </div>
        </div>

        <div className="rounded-2xl border border-hairline bg-card p-4 sm:p-5">
          <div className="text-xs text-ink-muted">Overall Accuracy</div>
          <div className="mt-2 font-display text-3xl sm:text-4xl font-bold text-ink">
            <CountUpNumber
              value={derived.overallAccuracy}
              decimals={1}
              suffix="%"
            />
          </div>
          <div className="mt-1 text-[11px] text-ink-muted">Across PCM</div>
        </div>

        <div className="rounded-2xl border border-hairline bg-card p-4 sm:p-5">
          <div className="text-xs text-ink-muted">Avg Time / Q</div>
          <div className="mt-2 font-display text-3xl sm:text-4xl font-bold">
            <CountUpNumber value={derived.avgTimeSec} suffix="s" />
          </div>
          <div className="mt-1 text-[11px] text-ink-muted">
            CET target: ~72s / Q
          </div>
        </div>

        <div className="rounded-2xl border border-hairline bg-card p-4 sm:p-5">
          <div className="flex items-center gap-1.5 text-xs text-ink-muted">
            <Flame className="h-3.5 w-3.5 text-accent" />
            <span>Study Streak</span>
          </div>
          <div className="mt-2 font-display text-3xl sm:text-4xl font-bold">
            <CountUpNumber value={derived.streak} />
            <span className="ml-1 text-base font-normal text-ink-muted">
              day{derived.streak === 1 ? '' : 's'}
            </span>
          </div>
          <div className="mt-1 text-[11px] text-ink-muted">Keep the chain alive</div>
        </div>
      </motion.section>

      {/* Progress Line Chart + Activity Calendar */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="min-w-0 rounded-2xl border border-hairline bg-card p-5 sm:p-6 lg:col-span-7">
          <div className="mb-4">
            <h2 className="font-display text-lg font-bold">
              Accuracy over time
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Daily accuracy percentage across your recent study sessions
            </p>
          </div>
          <ProgressLineChart data={derived.dailyProgress} />
        </div>

        <div className="min-w-0 rounded-2xl border border-hairline bg-card p-5 sm:p-6 lg:col-span-5 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-lg font-bold">
              Activity calendar
            </h2>
            <p className="text-xs text-ink-muted mt-0.5 mb-4">
              Daily practice volume over the past 10 weeks
            </p>
            <ActivityCalendar countsByDate={derived.countsByDate} />
          </div>

          {/* Subject Accuracy Bars */}
          <div className="mt-5 space-y-2.5 border-t border-hairline pt-4">
            {derived.subjectStats.map((sub) => {
              const meta = SUBJECT_META[sub.subject];
              return (
                <div key={sub.subject} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold">{sub.subject}</span>
                    <span className="font-mono-num text-ink-muted">
                      {sub.attempted > 0
                        ? `${sub.pct}% (${sub.correct}/${sub.attempted})`
                        : 'No attempts'}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted-surface">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${sub.pct}%`,
                        backgroundColor: meta.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Chapter Accuracy Table + Recent Tests */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="min-w-0 rounded-2xl border border-hairline bg-card p-5 sm:p-6 lg:col-span-7">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-lg font-bold">
                Accuracy by chapter
              </h2>
              <p className="text-xs text-ink-muted mt-0.5">
                Chapters with &lt; 10 attempts show &ldquo;Building sample&rdquo;
              </p>
            </div>
            <Target className="h-4 w-4 text-ink-muted" />
          </div>

          {derived.effectiveChapterStats.length === 0 ? (
            <div className="rounded-xl border border-dashed border-hairline bg-paper p-6 text-center text-sm text-ink-muted">
              No chapter attempts yet. Start a{' '}
              <Link href="/practice" className="text-accent underline">
                Practice drill
              </Link>{' '}
              to see your stats here.
            </div>
          ) : (
            <div className="space-y-2.5">
              {[...derived.effectiveChapterStats]
                .sort((a, b) => a.accuracy_pct - b.accuracy_pct)
                .map((ch) => {
                  const judgedWeak = ch.attempted >= 10 && ch.accuracy_pct < 50;
                  const buildingSample = ch.attempted < 10;
                  return (
                    <div
                      key={`${ch.subject}-${ch.chapter}`}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-hairline bg-paper px-3.5 py-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-sm text-ink truncate">
                            {ch.chapter}
                          </span>
                          {judgedWeak && (
                            <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-semibold text-rose-700 dark:text-rose-300">
                              Weak
                            </span>
                          )}
                          {buildingSample && (
                            <span className="rounded-full bg-muted-surface px-2 py-0.5 text-[10px] font-medium text-ink-muted">
                              {ch.attempted}/10 sample
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-ink-muted mt-0.5">
                          {ch.subject} · {ch.correct}/{ch.attempted} right ·{' '}
                          {ch.avg_time_sec ?? 0}s avg
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span
                          className={`font-mono-num text-sm font-bold ${
                            judgedWeak
                              ? 'text-rose-600 dark:text-rose-400'
                              : ch.accuracy_pct >= 70
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-ink'
                          }`}
                        >
                          {ch.accuracy_pct}%
                        </span>
                        <Link
                          href={`/practice?subject=${encodeURIComponent(
                            ch.subject
                          )}&chapter=${encodeURIComponent(ch.chapter)}&count=10`}
                          className="whitespace-nowrap rounded-lg border border-hairline bg-card px-2.5 py-1 text-xs font-semibold hover:border-accent hover:text-accent"
                        >
                          Practise 10 Qs
                        </Link>
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>

        <div className="min-w-0 rounded-2xl border border-hairline bg-card p-5 sm:p-6 lg:col-span-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-lg font-bold">Recent tests</h2>
              <p className="text-xs text-ink-muted mt-0.5">
                Jump back into full solution reviews
              </p>
            </div>
            <History className="h-4 w-4 text-ink-muted" />
          </div>

          {derived.recentTests.length === 0 ? (
            <div className="rounded-xl border border-dashed border-hairline bg-paper p-6 text-center text-sm text-ink-muted">
              No completed sessions yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {derived.recentTests.map(({ test, count, score, maxScore }) => (
                <Link
                  key={test.id}
                  href={`/results/${test.id}`}
                  className="flex items-center justify-between rounded-xl border border-hairline bg-paper px-3.5 py-3 transition-colors hover:border-accent"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-ink truncate">
                      {test.mode === 'mock'
                        ? 'CET Mock Test'
                        : `${test.subject ?? 'Practice'}${
                            test.chapter ? ` · ${test.chapter}` : ''
                          }`}
                    </div>
                    <div className="text-[11px] text-ink-muted">
                      {new Date(test.started_at).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                      })}{' '}
                      · {count} Qs
                    </div>
                  </div>
                  <div className="text-right font-mono-num">
                    <div className="text-sm font-bold text-ink">
                      {score}/{maxScore} marks
                    </div>
                    <div className="text-[10px] text-accent">Review →</div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
