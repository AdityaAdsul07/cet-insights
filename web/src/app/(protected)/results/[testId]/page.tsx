'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  MinusCircle,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { SUBJECTS, SUBJECT_META } from '@/lib/constants';
import { fetchTestResults } from '@/lib/data-service';
import type {
  AttemptRow,
  OptionKey,
  QuestionRow,
  Subject,
  TestRow,
} from '@/types/database';
import { CountUpNumber } from '@/components/CountUpNumber';
import { MathText } from '@/components/MathText';
import { ChartCardSkeleton, StatStripSkeleton } from '@/components/Skeletons';

type ReviewFilter = 'all' | 'wrong' | 'skipped' | 'correct';

export default function ResultsPage() {
  const params = useParams<{ testId: string }>();
  const testId = params.testId;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [test, setTest] = useState<TestRow | null>(null);
  const [attempts, setAttempts] = useState<AttemptRow[]>([]);
  const [questionsById, setQuestionsById] = useState<Record<string, QuestionRow>>({});
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('all');

  useEffect(() => {
    let mounted = true;
    fetchTestResults(testId)
      .then((res) => {
        if (!mounted) return;
        setTest(res.test);
        setAttempts(res.attempts);
        setQuestionsById(res.questionsById);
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
  }, [testId]);

  const summary = useMemo(() => {
    let earnedMarks = 0;
    let maxMarks = 0;
    let correctCount = 0;
    let wrongCount = 0;
    let skippedCount = 0;
    let totalTime = 0;
    let timedCount = 0;

    const bySubject = new Map<
      Subject,
      {
        subject: Subject;
        total: number;
        correct: number;
        earnedMarks: number;
        maxMarks: number;
        totalTime: number;
      }
    >();

    const byChapter = new Map<
      string,
      {
        subject: Subject;
        chapter: string;
        total: number;
        correct: number;
        earnedMarks: number;
        maxMarks: number;
      }
    >();

    for (const a of attempts) {
      const q = questionsById[a.q_id];
      const marks = q?.marks ?? 1;
      maxMarks += marks;
      if (a.is_correct) {
        earnedMarks += marks;
        correctCount += 1;
      } else if (a.selected_option === null) {
        skippedCount += 1;
      } else {
        wrongCount += 1;
      }

      if (typeof a.time_taken_sec === 'number') {
        totalTime += a.time_taken_sec;
        timedCount += 1;
      }

      if (q) {
        const subEntry = bySubject.get(q.subject) ?? {
          subject: q.subject,
          total: 0,
          correct: 0,
          earnedMarks: 0,
          maxMarks: 0,
          totalTime: 0,
        };
        subEntry.total += 1;
        subEntry.maxMarks += marks;
        if (a.is_correct) {
          subEntry.correct += 1;
          subEntry.earnedMarks += marks;
        }
        subEntry.totalTime += a.time_taken_sec ?? 0;
        bySubject.set(q.subject, subEntry);

        const chKey = `${q.subject}__${q.chapter}`;
        const chEntry = byChapter.get(chKey) ?? {
          subject: q.subject,
          chapter: q.chapter,
          total: 0,
          correct: 0,
          earnedMarks: 0,
          maxMarks: 0,
        };
        chEntry.total += 1;
        chEntry.maxMarks += marks;
        if (a.is_correct) {
          chEntry.correct += 1;
          chEntry.earnedMarks += marks;
        }
        byChapter.set(chKey, chEntry);
      }
    }

    const total = attempts.length;
    const accuracyPct = total > 0 ? Math.round((correctCount / total) * 1000) / 10 : 0;
    const avgTimeSec = timedCount > 0 ? Math.round(totalTime / timedCount) : 0;

    return {
      earnedMarks,
      maxMarks,
      total,
      correctCount,
      wrongCount,
      skippedCount,
      accuracyPct,
      avgTimeSec,
      subjectRows: SUBJECTS.map((s) => bySubject.get(s)).filter(Boolean) as Array<{
        subject: Subject;
        total: number;
        correct: number;
        earnedMarks: number;
        maxMarks: number;
        totalTime: number;
      }>,
      chapterRows: Array.from(byChapter.values()).sort(
        (a, b) => a.correct / a.total - b.correct / b.total
      ),
    };
  }, [attempts, questionsById]);

  const filteredAttempts = useMemo(() => {
    return attempts.filter((a) => {
      if (reviewFilter === 'correct') return a.is_correct;
      if (reviewFilter === 'skipped') return a.selected_option === null;
      if (reviewFilter === 'wrong')
        return !a.is_correct && a.selected_option !== null;
      return true;
    });
  }, [attempts, reviewFilter]);

  if (loading) {
    return (
      <div className="space-y-5">
        <StatStripSkeleton />
        <ChartCardSkeleton />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-700 dark:text-rose-300">
        {error}
      </div>
    );
  }

  if (attempts.length === 0) {
    return (
      <div className="rounded-2xl border border-hairline bg-card p-8 text-center space-y-3">
        <h1 className="font-display text-2xl font-bold">No attempts recorded</h1>
        <p className="text-sm text-ink-muted">
          This test session does not have any saved answers yet.
        </p>
        <div className="pt-2">
          <Link
            href="/practice"
            className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Back to Practice</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-hairline pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Dashboard</span>
          </Link>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            {test?.mode === 'mock' ? 'Mock Test Scorecard' : 'Practice Scorecard'}
          </h1>
          <p className="text-xs text-ink-muted mt-1">
            {test?.subject ? `${test.subject}${test.chapter ? ` · ${test.chapter}` : ''}` : 'Physics, Chemistry & Mathematics'} · No negative marking applied
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={test?.mode === 'mock' ? '/mock' : '/practice'}
            className="inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-xs sm:text-sm font-semibold text-paper hover:opacity-90"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Take another</span>
          </Link>
        </div>
      </div>

      {/* Top Stat Strip */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-hairline bg-card p-4 sm:p-5">
          <div className="text-xs text-ink-muted">Score</div>
          <div className="mt-2 font-display text-3xl sm:text-4xl font-bold text-ink">
            <CountUpNumber value={summary.earnedMarks} />
            <span className="text-lg font-normal text-ink-muted">
              /{summary.maxMarks}
            </span>
          </div>
          <div className="mt-1 text-[11px] text-ink-muted">Marks earned</div>
        </div>

        <div className="rounded-2xl border border-hairline bg-card p-4 sm:p-5">
          <div className="text-xs text-ink-muted">Accuracy</div>
          <div className="mt-2 font-display text-3xl sm:text-4xl font-bold">
            <CountUpNumber value={summary.accuracyPct} decimals={1} suffix="%" />
          </div>
          <div className="mt-1 text-[11px] text-ink-muted">
            {summary.correctCount} right · {summary.wrongCount} wrong ·{' '}
            {summary.skippedCount} skipped
          </div>
        </div>

        <div className="rounded-2xl border border-hairline bg-card p-4 sm:p-5">
          <div className="text-xs text-ink-muted">Pace</div>
          <div className="mt-2 font-display text-3xl sm:text-4xl font-bold">
            <CountUpNumber value={summary.avgTimeSec} suffix="s" />
          </div>
          <div className="mt-1 text-[11px] text-ink-muted">Avg per question</div>
        </div>

        <div className="rounded-2xl border border-hairline bg-card p-4 sm:p-5">
          <div className="text-xs text-ink-muted">Questions</div>
          <div className="mt-2 font-display text-3xl sm:text-4xl font-bold">
            <CountUpNumber value={summary.total} />
          </div>
          <div className="mt-1 text-[11px] text-ink-muted">Completed</div>
        </div>
      </section>

      {/* Subject & Chapter Breakdown */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-2xl border border-hairline bg-card p-5 lg:col-span-5">
          <h2 className="font-display text-lg font-bold mb-4">
            Subject breakdown
          </h2>
          <div className="space-y-3">
            {summary.subjectRows.map((row) => {
              const acc = Math.round((row.correct / row.total) * 100);
              const avgSec = Math.round(row.totalTime / row.total);
              const meta = SUBJECT_META[row.subject];
              return (
                <div
                  key={row.subject}
                  className="rounded-xl border border-hairline bg-paper p-3.5"
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.softBg}`}
                    >
                      {row.subject}
                    </span>
                    <span className="font-mono-num text-sm font-bold">
                      {row.earnedMarks}/{row.maxMarks} marks
                    </span>
                  </div>
                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-muted-surface">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${acc}%`,
                        backgroundColor: meta.color,
                      }}
                    />
                  </div>
                  <div className="mt-2 flex justify-between text-xs text-ink-muted font-mono-num">
                    <span>
                      {row.correct}/{row.total} correct ({acc}%)
                    </span>
                    <span>{avgSec}s / Q</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-hairline bg-card p-5 lg:col-span-7">
          <h2 className="font-display text-lg font-bold mb-4">
            Chapter breakdown
          </h2>
          <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
            {summary.chapterRows.map((ch) => {
              const acc = Math.round((ch.correct / ch.total) * 100);
              return (
                <div
                  key={`${ch.subject}-${ch.chapter}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-hairline bg-paper px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-ink">
                      {ch.chapter}
                    </div>
                    <div className="text-[11px] text-ink-muted">
                      {ch.subject} · {ch.correct}/{ch.total} correct
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`font-mono-num text-xs font-bold ${
                        acc < 50
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {acc}%
                    </span>
                    <Link
                      href={`/practice?subject=${encodeURIComponent(
                        ch.subject
                      )}&chapter=${encodeURIComponent(ch.chapter)}&count=10`}
                      className="whitespace-nowrap rounded-lg border border-hairline bg-card px-2.5 py-1 text-[11px] font-semibold hover:border-accent hover:text-accent"
                    >
                      Practise 10 Qs
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Question-by-Question Review */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold">
            Question-by-question review
          </h2>
          <div className="flex flex-wrap gap-1 rounded-xl border border-hairline bg-card p-1">
            {(
              [
                { id: 'all', label: `All (${summary.total})` },
                { id: 'wrong', label: `Wrong (${summary.wrongCount})` },
                { id: 'skipped', label: `Skipped (${summary.skippedCount})` },
                { id: 'correct', label: `Correct (${summary.correctCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setReviewFilter(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  reviewFilter === tab.id
                    ? 'bg-ink text-paper'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          {filteredAttempts.map((attempt, idx) => {
            const q = questionsById[attempt.q_id];
            const isSkipped = attempt.selected_option === null;
            const opts: Record<OptionKey, string | null> | null = q
              ? {
                  A: q.option_a,
                  B: q.option_b,
                  C: q.option_c,
                  D: q.option_d,
                }
              : null;

            return (
              <div
                key={attempt.id}
                className="rounded-2xl border border-hairline bg-card p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-hairline">
                  <div className="flex items-center gap-2">
                    {attempt.is_correct ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    ) : isSkipped ? (
                      <MinusCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                    ) : (
                      <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                    )}
                    <span className="font-mono-num text-xs font-semibold">
                      #{idx + 1} · {attempt.q_id}
                    </span>
                    {q && (
                      <span className="text-xs text-ink-muted">
                        {q.subject} · {q.chapter}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-3 font-mono-num text-xs text-ink-muted">
                    {typeof attempt.time_taken_sec === 'number' && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {attempt.time_taken_sec}s
                      </span>
                    )}
                    <span className="font-semibold text-ink">
                      {attempt.is_correct
                        ? `+${q?.marks ?? 1} ${(q?.marks ?? 1) === 1 ? 'mark' : 'marks'}`
                        : '0 marks'}
                    </span>
                  </div>
                </div>

                {q?.has_diagram && q.image_url && (
                  <div className="mt-3 rounded-xl border border-hairline bg-paper p-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={q.image_url}
                      alt={`Diagram for ${q.q_id}`}
                      className="mx-auto max-h-48 w-auto object-contain"
                    />
                  </div>
                )}

                {q?.question_text && (
                  <div className="mt-3 text-sm leading-relaxed text-ink">
                    <MathText text={q.question_text} />
                  </div>
                )}

                <div className="mt-3 flex flex-wrap gap-2 text-xs">
                  <span className="rounded-lg border border-hairline bg-paper px-3 py-1.5">
                    Your answer:{' '}
                    <strong className="font-mono">
                      {attempt.selected_option ?? 'Skipped'}
                    </strong>
                    {opts &&
                      attempt.selected_option &&
                      opts[attempt.selected_option] && (
                        <span className="ml-1.5 text-ink-muted">
                          (
                          <MathText text={opts[attempt.selected_option]!} />)
                        </span>
                      )}
                  </span>

                  {q?.correct_option && (
                    <span className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-emerald-800 dark:text-emerald-300">
                      Correct answer:{' '}
                      <strong className="font-mono">{q.correct_option}</strong>
                      {opts && opts[q.correct_option] && (
                        <span className="ml-1.5">
                          (<MathText text={opts[q.correct_option]!} />)
                        </span>
                      )}
                    </span>
                  )}
                </div>

                {q?.explanation && (
                  <div className="mt-3 rounded-xl bg-muted-surface/70 px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed text-ink">
                    <span className="font-semibold text-ink-muted mr-1.5">
                      Explanation:
                    </span>
                    <MathText text={q.explanation} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
