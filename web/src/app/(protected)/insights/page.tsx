'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  Database,
  Filter,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  aggregateChapters,
  getAvailableYears,
  getDifficultyMix,
  getMarksDistribution,
  getTopRepeatedChapters,
  getYearComparisonByChapter,
} from '@/lib/analytics';
import { SUBJECTS, SUBJECT_META } from '@/lib/constants';
import { fetchInsightsData } from '@/lib/data-service';
import type {
  PyqChapterWeightageRow,
  QuestionRow,
  Subject,
} from '@/types/database';
import { CountUpNumber } from '@/components/CountUpNumber';
import { ChartCardSkeleton, StatStripSkeleton } from '@/components/Skeletons';
import {
  DifficultyMixChart,
  MarksDistributionChart,
  TopChaptersChart,
  YearComparisonChart,
} from '@/components/insights/InsightsCharts';

export default function InsightsPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [weightage, setWeightage] = useState<PyqChapterWeightageRow[]>([]);
  const [questions, setQuestions] = useState<QuestionRow[]>([]);
  const [dataSource, setDataSource] = useState<'supabase' | 'snapshot'>('snapshot');

  const [subjectFilter, setSubjectFilter] = useState<Subject | 'All'>('All');
  const [yearFilter, setYearFilter] = useState<number | 'All'>('All');
  const [ledgerSubject, setLedgerSubject] = useState<Subject | 'All'>('All');
  const [chapterSearch, setChapterSearch] = useState('');

  useEffect(() => {
    let mounted = true;
    fetchInsightsData()
      .then((res) => {
        if (!mounted) return;
        setWeightage(res.weightage);
        setQuestions(res.questions);
        setDataSource(res.source);
        setLoading(false);
      })
      .catch((err: Error) => {
        if (!mounted) return;
        setError(err.message);
        setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  function handleTopSubjectChange(next: Subject | 'All') {
    setSubjectFilter(next);
    setLedgerSubject(next);
  }

  const years = useMemo(() => getAvailableYears(weightage), [weightage]);

  const allChapters = useMemo(
    () => aggregateChapters(weightage, subjectFilter, yearFilter),
    [weightage, subjectFilter, yearFilter]
  );

  const ledgerBaseChapters = useMemo(
    () => aggregateChapters(weightage, ledgerSubject, yearFilter),
    [weightage, ledgerSubject, yearFilter]
  );

  const top10 = useMemo(
    () => getTopRepeatedChapters(weightage, subjectFilter, yearFilter, 10),
    [weightage, subjectFilter, yearFilter]
  );

  const yearComparison = useMemo(
    () => getYearComparisonByChapter(weightage, subjectFilter, years, 8),
    [weightage, subjectFilter, years]
  );

  const difficultyMix = useMemo(
    () => getDifficultyMix(questions, subjectFilter, yearFilter),
    [questions, subjectFilter, yearFilter]
  );

  const marksDist = useMemo(
    () => getMarksDistribution(questions, yearFilter),
    [questions, yearFilter]
  );

  const filteredTable = useMemo(() => {
    const q = chapterSearch.trim().toLowerCase();
    if (!q) return ledgerBaseChapters;
    return ledgerBaseChapters.filter((c) => c.chapter.toLowerCase().includes(q));
  }, [ledgerBaseChapters, chapterSearch]);

  const totalQs = useMemo(
    () => allChapters.reduce((sum, c) => sum + c.totalQuestions, 0),
    [allChapters]
  );
  const totalMarks = useMemo(
    () => allChapters.reduce((sum, c) => sum + c.totalMarks, 0),
    [allChapters]
  );
  const topChapter = top10[0];

  const canComputeTrend =
    yearFilter === 'All' && years.includes(2025) && years.includes(2026);

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-700 dark:text-rose-300">
        Failed to load PYQ insights: {error}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Asymmetric Editorial Header */}
      <section className="flex flex-col gap-5 border-b border-hairline pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 space-y-2 max-w-2xl">
          <div className="inline-flex max-w-full flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-ink-muted">
            <Database className="h-3.5 w-3.5 shrink-0 text-accent" />
            <span className="break-words">
              PYQ Blueprint ·{' '}
              {dataSource === 'supabase' ? 'Live Supabase' : '2025–2026 Dataset'}
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight break-words">
            Where MHT-CET marks actually come from.
          </h1>
          <p className="text-sm text-ink-muted leading-relaxed break-words">
            Built from {questions.length || 598} active shift questions. Filter
            by subject or exam year to spot high-frequency chapters before you
            pick what to practise next.
          </p>
        </div>

        {/* Subject & Year Filters: single-line nowrap with horizontal scroll fallback on narrow screens */}
        <div className="min-w-0 flex flex-col gap-2.5 sm:flex-row sm:items-center lg:shrink-0">
          <div
            role="group"
            aria-label="Filter by subject"
            className="flex flex-nowrap items-center gap-1 overflow-x-auto whitespace-nowrap rounded-xl border border-hairline bg-card p-1 max-w-full"
          >
            {(['All', ...SUBJECTS] as const).map((sub) => {
              const active = subjectFilter === sub;
              return (
                <button
                  key={sub}
                  type="button"
                  onClick={() => handleTopSubjectChange(sub)}
                  className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-ink text-paper'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {sub === 'All' ? 'All PCM' : SUBJECT_META[sub].short}
                </button>
              );
            })}
          </div>

          <div
            role="group"
            aria-label="Filter by year"
            className="flex flex-nowrap items-center gap-1 overflow-x-auto whitespace-nowrap rounded-xl border border-hairline bg-card p-1 max-w-full"
          >
            <Filter className="ml-2 h-3.5 w-3.5 shrink-0 text-ink-muted" />
            <button
              type="button"
              onClick={() => setYearFilter('All')}
              className={`shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1.5 font-mono text-xs font-medium transition-colors ${
                yearFilter === 'All'
                  ? 'bg-ink text-paper'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              All yrs
            </button>
            {years.map((y) => (
              <button
                key={y}
                type="button"
                onClick={() => setYearFilter(y)}
                className={`shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1.5 font-mono text-xs font-medium transition-colors ${
                  yearFilter === y
                    ? 'bg-ink text-paper'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {y}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Top Stat Strip */}
      {loading ? (
        <StatStripSkeleton />
      ) : (
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="grid grid-cols-2 gap-3 lg:grid-cols-12"
        >
          <div className="rounded-2xl border border-hairline bg-card p-4 sm:p-5 lg:col-span-3">
            <div className="text-xs font-medium text-ink-muted">
              Active PYQs
            </div>
            <div className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">
              <CountUpNumber value={totalQs} />
            </div>
            <div className="mt-1 text-[11px] text-ink-muted">
              {yearFilter === 'All' ? 'Across all shifts' : `${yearFilter} paper`}
            </div>
          </div>

          <div className="rounded-2xl border border-hairline bg-card p-4 sm:p-5 lg:col-span-3">
            <div className="text-xs font-medium text-ink-muted">
              Total Marks Pool
            </div>
            <div className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">
              <CountUpNumber value={totalMarks} />
            </div>
            <div className="mt-1 text-[11px] text-ink-muted">
              Maths carries 2 marks / Q
            </div>
          </div>

          <div className="rounded-2xl border border-hairline bg-card p-4 sm:p-5 lg:col-span-2">
            <div className="text-xs font-medium text-ink-muted">Chapters</div>
            <div className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">
              <CountUpNumber value={allChapters.length} />
            </div>
            <div className="mt-1 text-[11px] text-ink-muted">Tested topics</div>
          </div>

          <div className="col-span-2 rounded-2xl border border-hairline bg-card p-4 sm:p-5 lg:col-span-4 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                  <Sparkles className="h-3.5 w-3.5 text-ink" />
                  Most repeated chapter
                </span>
                <p className="text-[11px] text-ink-muted/80 mt-0.5">
                  Based on 2025–2026 shifts.
                </p>
              </div>
              {topChapter && (
                <span
                  className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                    SUBJECT_META[topChapter.subject].softBg
                  }`}
                >
                  {topChapter.subject}
                </span>
              )}
            </div>
            {topChapter ? (
              <div className="mt-2 flex items-baseline justify-between gap-2">
                <div className="font-display text-lg sm:text-xl font-bold truncate">
                  {topChapter.chapter}
                </div>
                <div className="shrink-0 font-mono-num text-xs text-ink-muted">
                  <strong className="text-ink">{topChapter.totalQuestions}</strong>{' '}
                  Qs · {topChapter.totalMarks} marks
                </div>
              </div>
            ) : (
              <div className="mt-2 text-sm text-ink-muted">No matches</div>
            )}
          </div>
        </motion.section>
      )}

      {/* Main Charts: Asymmetric 7 / 5 split */}
      {loading ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <ChartCardSkeleton heightClass="h-80" />
          </div>
          <div className="lg:col-span-5">
            <ChartCardSkeleton heightClass="h-80" />
          </div>
        </div>
      ) : (
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Top 10 Most Repeated Chapters */}
          <div className="min-w-0 rounded-2xl border border-hairline bg-card p-5 sm:p-6 lg:col-span-7">
            <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
              <div>
                <h2 className="font-display text-lg sm:text-xl font-bold">
                  Top 10 most repeated chapters
                </h2>
                <p className="text-xs text-ink-muted mt-0.5">
                  Based on 2025–2026 shifts. Click any bar or button to practise.
                </p>
              </div>
              <div className="flex items-center gap-2.5 text-[11px] text-ink-muted">
                {SUBJECTS.map((s) => (
                  <span key={s} className="inline-flex items-center gap-1.5">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: SUBJECT_META[s].color }}
                    />
                    {SUBJECT_META[s].short}
                  </span>
                ))}
              </div>
            </div>
            {top10.length > 0 ? (
              <TopChaptersChart data={top10} />
            ) : (
              <div className="py-16 text-center text-sm text-ink-muted">
                No chapter data for this filter.
              </div>
            )}
          </div>

          {/* Year-wise Comparison */}
          <div className="min-w-0 rounded-2xl border border-hairline bg-card p-5 sm:p-6 lg:col-span-5">
            <div className="mb-4">
              <h2 className="font-display text-lg sm:text-xl font-bold">
                Year-wise shift comparison
              </h2>
              <p className="text-xs text-ink-muted mt-0.5">
                How top chapters repeated between {years.join(' & ') || 'years'}
              </p>
            </div>
            {yearComparison.length > 0 ? (
              <YearComparisonChart data={yearComparison} years={years} />
            ) : (
              <div className="py-16 text-center text-sm text-ink-muted">
                No yearly comparison available.
              </div>
            )}
          </div>
        </section>
      )}

      {/* Secondary Row: Difficulty Mix + Marks Distribution */}
      {loading ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <ChartCardSkeleton heightClass="h-56" />
          </div>
          <div className="lg:col-span-6">
            <ChartCardSkeleton heightClass="h-56" />
          </div>
        </div>
      ) : (
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="min-w-0 rounded-2xl border border-hairline bg-card p-5 sm:p-6 lg:col-span-6">
            <div className="mb-4">
              <h2 className="font-display text-lg sm:text-xl font-bold">
                Difficulty mix
              </h2>
              <p className="text-xs text-ink-muted mt-0.5">
                Share of Easy, Medium, and Hard questions
              </p>
            </div>
            <DifficultyMixChart data={difficultyMix} />
          </div>

          <div className="min-w-0 rounded-2xl border border-hairline bg-card p-5 sm:p-6 lg:col-span-6">
            <div className="mb-4">
              <h2 className="font-display text-lg sm:text-xl font-bold">
                Marks distribution by subject
              </h2>
              <p className="text-xs text-ink-muted mt-0.5">
                Maths is 1/3 of questions but 1/2 of the 200-mark CET paper
              </p>
            </div>
            <MarksDistributionChart data={marksDist} />
          </div>
        </section>
      )}

      {/* Chapter-wise Weightage Explorer */}
      <section className="min-w-0 rounded-2xl border border-hairline bg-card p-5 sm:p-6">
        <div className="flex flex-col gap-4 mb-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold">
                Chapter-wise weightage ledger
              </h2>
              <p className="text-xs text-ink-muted mt-0.5">
                Every chapter ranked by frequency with 2025 → 2026 shift trends
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              {/* Ledger subject filter chips */}
              <div
                role="group"
                aria-label="Filter ledger by subject"
                className="flex flex-nowrap items-center gap-1 overflow-x-auto whitespace-nowrap rounded-xl border border-hairline bg-paper p-1"
              >
                {(['All', ...SUBJECTS] as const).map((sub) => {
                  const active = ledgerSubject === sub;
                  return (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => setLedgerSubject(sub)}
                      className={`shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-ink text-paper'
                          : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      {sub === 'All'
                        ? 'All'
                        : sub === 'Mathematics'
                          ? 'Maths'
                          : sub}
                    </button>
                  );
                })}
              </div>

              {/* Search within selected subject */}
              <div className="relative w-full sm:w-60">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                <input
                  type="search"
                  value={chapterSearch}
                  onChange={(e) => setChapterSearch(e.target.value)}
                  placeholder={`Search ${
                    ledgerSubject === 'All' ? 'chapters' : ledgerSubject
                  }...`}
                  aria-label="Search chapters"
                  className="w-full rounded-xl border border-hairline bg-paper py-2 pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted/70 focus:border-accent"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-hairline text-[11px] font-mono uppercase tracking-wider text-ink-muted">
                <th className="py-2.5 pr-3">#</th>
                <th className="py-2.5 pr-3">Chapter</th>
                <th className="py-2.5 pr-3">Subject</th>
                {years.map((y) => (
                  <th key={y} className="py-2.5 px-2 text-right">
                    {y}
                  </th>
                ))}
                <th className="py-2.5 px-2 text-center">Trend</th>
                <th className="py-2.5 px-2 text-right">Total Qs</th>
                <th className="py-2.5 px-2 text-right">Marks</th>
                <th className="py-2.5 pl-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {filteredTable.slice(0, 30).map((row, idx) => {
                const c2025 = row.byYear[2025]?.q_count ?? 0;
                const c2026 = row.byYear[2026]?.q_count ?? 0;
                const diff = canComputeTrend ? c2026 - c2025 : null;

                let trendSymbol = '—';
                let trendClass = 'text-ink-muted';
                let trendLabel = 'Trend unavailable';

                if (diff !== null) {
                  if (diff > 0) {
                    trendSymbol = '↑';
                    trendClass =
                      'text-emerald-700 dark:text-emerald-400 font-bold';
                    trendLabel = `Increased from ${c2025} in 2025 to ${c2026} in 2026`;
                  } else if (diff < 0) {
                    trendSymbol = '↓';
                    trendClass = 'text-rose-600 dark:text-rose-400 font-bold';
                    trendLabel = `Decreased from ${c2025} in 2025 to ${c2026} in 2026`;
                  } else {
                    trendSymbol = '→';
                    trendClass = 'text-ink-muted font-semibold';
                    trendLabel = `Unchanged at ${c2025} in 2025 and 2026`;
                  }
                }

                return (
                  <tr
                    key={`${row.subject}-${row.chapter}`}
                    className="hover:bg-muted-surface/40 transition-colors"
                  >
                    <td className="py-3 pr-3 font-mono-num text-xs text-ink-muted">
                      {idx + 1}
                    </td>
                    <td className="py-3 pr-3 font-medium text-ink">
                      {row.chapter}
                    </td>
                    <td className="py-3 pr-3">
                      <span
                        className={`inline-block rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                          SUBJECT_META[row.subject].softBg
                        }`}
                      >
                        {SUBJECT_META[row.subject].short}
                      </span>
                    </td>
                    {years.map((y) => (
                      <td
                        key={y}
                        className="py-3 px-2 text-right font-mono-num text-xs text-ink-muted"
                      >
                        {row.byYear[y]?.q_count ?? 0}
                      </td>
                    ))}
                    <td className="py-3 px-2 text-center font-mono text-sm">
                      <span
                        title={trendLabel}
                        aria-label={trendLabel}
                        className={trendClass}
                      >
                        {trendSymbol}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-right font-mono-num font-semibold text-ink">
                      {row.totalQuestions}
                    </td>
                    <td className="py-3 px-2 text-right font-mono-num text-xs text-ink-muted">
                      {row.totalMarks} marks
                    </td>
                    <td className="py-3 pl-3 text-right">
                      <Link
                        href={`/practice?subject=${encodeURIComponent(
                          row.subject
                        )}&chapter=${encodeURIComponent(row.chapter)}&count=10`}
                        className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-hairline bg-paper px-2.5 py-1 text-xs font-medium text-ink hover:border-accent hover:text-accent transition-colors"
                      >
                        <span>Practise 10 Qs</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
              {filteredTable.length === 0 && (
                <tr>
                  <td
                    colSpan={7 + years.length}
                    className="py-10 text-center text-sm text-ink-muted"
                  >
                    No chapters match &ldquo;{chapterSearch}&rdquo;
                    {ledgerSubject !== 'All' ? ` in ${ledgerSubject}` : ''}.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          {filteredTable.length > 30 && (
            <p className="mt-3 text-xs text-ink-muted">
              Showing top 30 of {filteredTable.length} chapters. Use the search
              or subject filter to narrow down.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
