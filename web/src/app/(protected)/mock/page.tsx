'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence } from 'framer-motion';
import {
  AlertTriangle,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Clock,
  FlaskConical,
  Grid2x2,
  Play,
  Send,
  X,
} from 'lucide-react';
import { SUBJECTS, SUBJECT_META } from '@/lib/constants';
import {
  createTestSession,
  fetchPlayableCatalog,
  finishTestSession,
  recordAttemptsBatch,
} from '@/lib/data-service';
import { DEV_SEED_STORAGE_KEY, isSupabaseConfigured } from '@/lib/supabase/config';
import type { OptionKey, PlayableQuestion, Subject } from '@/types/database';
import { EmptyQuestionBankState } from '@/components/EmptyQuestionBankState';
import { QuestionSkeleton } from '@/components/Skeletons';
import { QuestionCard } from '@/components/quiz/QuestionCard';

type PaletteState = 'not_visited' | 'answered' | 'skipped' | 'marked';

export default function MockTestPage() {
  const router = useRouter();
  const isDevEnv =
    process.env.NODE_ENV === 'development' || !isSupabaseConfigured();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [totalMetadataCount, setTotalMetadataCount] = useState(0);
  const [playablePool, setPlayablePool] = useState<PlayableQuestion[]>([]);
  const [usingDevSeed, setUsingDevSeed] = useState(false);

  // Mock config
  const [mockSize, setMockSize] = useState<'mini' | 'medium' | 'full'>('mini');

  // Active exam state
  const [testId, setTestId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<PlayableQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, OptionKey | null>>({});
  const [visited, setVisited] = useState<Record<string, boolean>>({});
  const [marked, setMarked] = useState<Record<string, boolean>>({});
  const [timeSpentByQ, setTimeSpentByQ] = useState<Record<string, number>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);

  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [mobilePaletteOpen, setMobilePaletteOpen] = useState(false);

  const autoSubmittedRef = useRef(false);

  const loadCatalog = useCallback(async (seedEnabled: boolean) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchPlayableCatalog(seedEnabled);
      setTotalMetadataCount(res.totalMetadataCount);
      setPlayablePool(res.playableQuestions);
      setUsingDevSeed(res.usingDevSeed);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const savedPref =
      typeof window !== 'undefined'
        ? window.localStorage.getItem(DEV_SEED_STORAGE_KEY)
        : null;
    const shouldSeed = savedPref !== '0';
    loadCatalog(shouldSeed);
  }, [loadCatalog]);

  function handleLoadDevSeed() {
    window.localStorage.setItem(DEV_SEED_STORAGE_KEY, '1');
    loadCatalog(true);
  }

  // Group pool by subject (CET order: Physics -> Chemistry -> Mathematics)
  const poolBySubject = useMemo(() => {
    const map: Record<Subject, PlayableQuestion[]> = {
      Physics: [],
      Chemistry: [],
      Mathematics: [],
    };
    for (const q of playablePool) {
      map[q.subject].push(q);
    }
    return map;
  }, [playablePool]);

  const perSubjectCap = mockSize === 'mini' ? 10 : mockSize === 'medium' ? 25 : 50;

  const plannedQuestions = useMemo(() => {
    const ordered: PlayableQuestion[] = [];
    for (const sub of SUBJECTS) {
      const list = poolBySubject[sub].slice(0, perSubjectCap);
      ordered.push(...list);
    }
    return ordered;
  }, [poolBySubject, perSubjectCap]);

  // Real CET: 180 min for 150 Qs (72s per Q). Scale proportionally.
  const plannedSeconds = useMemo(() => {
    if (plannedQuestions.length === 0) return 0;
    if (plannedQuestions.length >= 150) return 180 * 60;
    return Math.max(5 * 60, Math.round(plannedQuestions.length * 72));
  }, [plannedQuestions.length]);

  const submitExam = useCallback(async () => {
    if (!testId || submitting) return;
    setSubmitting(true);
    setConfirmOpen(false);
    try {
      const batch = questions.map((q) => {
        const sel = answers[q.q_id] ?? null;
        return {
          test_id: testId,
          q_id: q.q_id,
          selected_option: sel,
          is_correct: sel !== null && sel === q.correct_option,
          time_taken_sec: timeSpentByQ[q.q_id] ?? 0,
        };
      });

      await recordAttemptsBatch(batch);
      await finishTestSession(testId);
      router.push(`/results/${testId}`);
    } catch (err) {
      setError((err as Error).message);
      setSubmitting(false);
    }
  }, [answers, questions, router, submitting, testId, timeSpentByQ]);

  // Countdown + per-question active time tracking
  useEffect(() => {
    if (!testId || submitting) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          return 0;
        }
        return prev - 1;
      });
      const activeQ = questions[currentIndex];
      if (activeQ) {
        setTimeSpentByQ((prev) => ({
          ...prev,
          [activeQ.q_id]: (prev[activeQ.q_id] ?? 0) + 1,
        }));
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [currentIndex, questions, submitting, testId]);

  // Auto-submit when countdown hits 0
  useEffect(() => {
    if (testId && secondsLeft === 0 && !autoSubmittedRef.current && questions.length > 0) {
      autoSubmittedRef.current = true;
      submitExam();
    }
  }, [questions.length, secondsLeft, submitExam, testId]);

  const currentQuestion = questions[currentIndex];

  const jumpToQuestion = useCallback(
    (index: number) => {
      const target = questions[index];
      if (!target) return;
      setCurrentIndex(index);
      setVisited((prev) => ({ ...prev, [target.q_id]: true }));
      setMobilePaletteOpen(false);
    },
    [questions]
  );

  // Keyboard shortcuts during Mock
  useEffect(() => {
    if (!testId || !currentQuestion || confirmOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      const key = e.key.toUpperCase();
      if (key === 'A' || key === 'B' || key === 'C' || key === 'D') {
        e.preventDefault();
        setAnswers((prev) => ({
          ...prev,
          [currentQuestion.q_id]: key as OptionKey,
        }));
      } else if (key === 'N') {
        e.preventDefault();
        if (currentIndex + 1 < questions.length) {
          jumpToQuestion(currentIndex + 1);
        }
      } else if (key === 'M') {
        e.preventDefault();
        setMarked((prev) => ({
          ...prev,
          [currentQuestion.q_id]: !prev[currentQuestion.q_id],
        }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmOpen, currentIndex, currentQuestion, jumpToQuestion, questions.length, testId]);

  async function startMock() {
    if (plannedQuestions.length === 0) return;
    setStarting(true);
    setError(null);
    autoSubmittedRef.current = false;

    try {
      const test = await createTestSession({
        mode: 'mock',
        subject: null,
        chapter: null,
      });

      const first = plannedQuestions[0];
      setTestId(test.id);
      setQuestions(plannedQuestions);
      setCurrentIndex(0);
      setAnswers({});
      setMarked({});
      setTimeSpentByQ({});
      setVisited(first ? { [first.q_id]: true } : {});
      setSecondsLeft(plannedSeconds);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setStarting(false);
    }
  }

  function getQuestionState(qId: string): PaletteState {
    if (marked[qId]) return 'marked';
    if (answers[qId]) return 'answered';
    if (visited[qId]) return 'skipped';
    return 'not_visited';
  }

  const paletteCounts = useMemo(() => {
    const counts: Record<PaletteState, number> = {
      not_visited: 0,
      answered: 0,
      skipped: 0,
      marked: 0,
    };
    for (const q of questions) {
      const st = getQuestionState(q.q_id);
      counts[st] += 1;
    }
    return counts;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answers, marked, questions, visited]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl">
        <QuestionSkeleton />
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

  if (playablePool.length === 0) {
    return (
      <div className="mx-auto max-w-3xl space-y-5">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            MHT-CET Mock Test
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            Timed Physics + Chemistry + Mathematics simulation.
          </p>
        </div>
        <EmptyQuestionBankState
          totalMetadataCount={totalMetadataCount}
          canLoadDevSeed={isDevEnv || totalMetadataCount >= 0}
          onLoadDevSeed={handleLoadDevSeed}
        />
      </div>
    );
  }

  // Active Mock Exam Screen
  if (testId && currentQuestion) {
    const mins = Math.floor(secondsLeft / 60);
    const secs = secondsLeft % 60;
    const timerTone =
      secondsLeft <= 60
        ? 'border-rose-500 bg-rose-500/15 text-rose-700 dark:text-rose-300 animate-pulse'
        : secondsLeft <= 300
          ? 'border-amber-500/60 bg-amber-500/10 text-amber-800 dark:text-amber-300'
          : 'border-hairline bg-card text-ink';

    const subjectStartIndex = (sub: Subject) =>
      questions.findIndex((q) => q.subject === sub);

    const paletteBody = (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2 text-[11px]">
          <div className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 rounded bg-emerald-600" />
            <span>Answered ({paletteCounts.answered})</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 rounded bg-cobalt" />
            <span>Review ({paletteCounts.marked})</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 rounded border border-amber-500 bg-amber-500/20" />
            <span>Skipped ({paletteCounts.skipped})</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 rounded border border-hairline bg-paper" />
            <span>Not visited ({paletteCounts.not_visited})</span>
          </div>
        </div>

        <div className="space-y-3">
          {SUBJECTS.map((sub) => {
            const subQs = questions
              .map((q, idx) => ({ q, idx }))
              .filter((item) => item.q.subject === sub);
            if (subQs.length === 0) return null;

            return (
              <div key={sub}>
                <div className="mb-1.5 text-[11px] font-mono uppercase tracking-wider text-ink-muted">
                  {sub} ({subQs.length})
                </div>
                <div className="grid grid-cols-6 gap-1.5">
                  {subQs.map(({ q, idx }) => {
                    const state = getQuestionState(q.q_id);
                    const isCurrent = idx === currentIndex;
                    let cls =
                      'border-hairline bg-paper text-ink hover:border-ink/40';
                    if (state === 'answered') {
                      cls = 'border-emerald-600 bg-emerald-600 text-white';
                    } else if (state === 'marked') {
                      cls = 'border-cobalt bg-cobalt text-white';
                    } else if (state === 'skipped') {
                      cls =
                        'border-amber-500/60 bg-amber-500/15 text-amber-900 dark:text-amber-200';
                    }

                    return (
                      <button
                        key={q.q_id}
                        type="button"
                        onClick={() => jumpToQuestion(idx)}
                        aria-label={`Question ${idx + 1} (${state})`}
                        className={`relative flex h-9 items-center justify-center rounded-lg border font-mono-num text-xs font-semibold transition-transform ${cls} ${
                          isCurrent ? 'ring-2 ring-accent ring-offset-1 ring-offset-card' : ''
                        }`}
                      >
                        {idx + 1}
                        {marked[q.q_id] && answers[q.q_id] && (
                          <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-emerald-400 ring-1 ring-card" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );

    return (
      <div className="space-y-4">
        {/* Exam Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-hairline bg-card px-4 py-3">
          {/* Subject Section Switcher */}
          <div className="flex items-center gap-1 overflow-x-auto">
            {SUBJECTS.map((sub) => {
              const firstIdx = subjectStartIndex(sub);
              if (firstIdx === -1) return null;
              const active = currentQuestion.subject === sub;
              return (
                <button
                  key={sub}
                  type="button"
                  onClick={() => jumpToQuestion(firstIdx)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-ink text-paper'
                      : 'text-ink-muted hover:text-ink hover:bg-muted-surface'
                  }`}
                >
                  {SUBJECT_META[sub].short}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <div
              aria-live="polite"
              className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-mono-num text-sm font-bold transition-colors ${timerTone}`}
            >
              <Clock className="h-4 w-4" />
              <span>
                {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setMobilePaletteOpen(true)}
              className="flex lg:hidden items-center gap-1.5 rounded-xl border border-hairline bg-paper px-3 py-1.5 text-xs font-semibold text-ink"
            >
              <Grid2x2 className="h-4 w-4" />
              <span>
                {paletteCounts.answered}/{questions.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              disabled={submitting}
              className="flex items-center gap-1.5 rounded-xl bg-accent px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-white hover:bg-accent-hover transition-colors"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Submit</span>
            </button>
          </div>
        </div>

        {/* Main Exam Grid */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <AnimatePresence mode="wait">
              <QuestionCard
                key={currentQuestion.q_id}
                question={currentQuestion}
                questionNumber={currentIndex + 1}
                totalQuestions={questions.length}
                selectedOption={answers[currentQuestion.q_id] ?? null}
                showFeedback={false}
                onSelectOption={(opt) =>
                  setAnswers((prev) => ({
                    ...prev,
                    [currentQuestion.q_id]: opt,
                  }))
                }
              />
            </AnimatePresence>

            {/* Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setMarked((prev) => ({
                      ...prev,
                      [currentQuestion.q_id]: !prev[currentQuestion.q_id],
                    }))
                  }
                  className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm font-medium transition-colors ${
                    marked[currentQuestion.q_id]
                      ? 'border-cobalt bg-cobalt-soft text-cobalt'
                      : 'border-hairline bg-card text-ink-muted hover:text-ink'
                  }`}
                >
                  <Bookmark className="h-4 w-4" />
                  <span>
                    {marked[currentQuestion.q_id]
                      ? 'Marked'
                      : 'Mark for review'}
                  </span>
                </button>

                {answers[currentQuestion.q_id] && (
                  <button
                    type="button"
                    onClick={() =>
                      setAnswers((prev) => ({
                        ...prev,
                        [currentQuestion.q_id]: null,
                      }))
                    }
                    className="rounded-xl border border-hairline bg-card px-3 py-2.5 text-xs font-medium text-ink-muted hover:text-ink"
                  >
                    Clear
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentIndex === 0}
                  onClick={() => jumpToQuestion(currentIndex - 1)}
                  className="flex items-center gap-1 rounded-xl border border-hairline bg-card px-3.5 py-2.5 text-xs sm:text-sm font-medium text-ink disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>Prev</span>
                </button>
                <button
                  type="button"
                  disabled={currentIndex + 1 >= questions.length}
                  onClick={() => jumpToQuestion(currentIndex + 1)}
                  className="flex items-center gap-1 rounded-xl bg-ink px-4 py-2.5 text-xs sm:text-sm font-semibold text-paper disabled:opacity-40"
                >
                  <span>Next</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Desktop Question Palette */}
          <aside className="hidden lg:block lg:col-span-4">
            <div className="sticky top-20 rounded-2xl border border-hairline bg-card p-5">
              <h2 className="font-display text-sm font-bold mb-3">
                Question Palette
              </h2>
              {paletteBody}
            </div>
          </aside>
        </div>

        {/* Mobile Palette Sheet */}
        {mobilePaletteOpen && (
          <div className="fixed inset-0 z-50 flex items-end bg-black/50 lg:hidden">
            <div className="max-h-[82vh] w-full overflow-y-auto rounded-t-2xl border-t border-hairline bg-card p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-base font-bold">
                  Question Palette
                </h2>
                <button
                  type="button"
                  onClick={() => setMobilePaletteOpen(false)}
                  aria-label="Close palette"
                  className="rounded-lg p-1.5 text-ink-muted hover:text-ink"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {paletteBody}
            </div>
          </div>
        )}

        {/* Confirm Before Submit Dialog */}
        {confirmOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-submit-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          >
            <div className="w-full max-w-md rounded-2xl border border-hairline bg-card p-6 shadow-xl">
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-accent-soft p-2.5 text-accent">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <h2
                    id="confirm-submit-title"
                    className="font-display text-lg font-bold"
                  >
                    Submit mock test?
                  </h2>
                  <p className="mt-1 text-xs text-ink-muted">
                    No negative marking in MHT-CET. Once submitted, answers lock
                    and your full review opens.
                  </p>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-xl border border-hairline bg-paper p-3">
                  <div className="text-ink-muted">Answered</div>
                  <div className="mt-0.5 font-display text-xl font-bold text-emerald-600 dark:text-emerald-400">
                    {paletteCounts.answered}
                  </div>
                </div>
                <div className="rounded-xl border border-hairline bg-paper p-3">
                  <div className="text-ink-muted">Marked for review</div>
                  <div className="mt-0.5 font-display text-xl font-bold text-cobalt">
                    {paletteCounts.marked}
                  </div>
                </div>
                <div className="rounded-xl border border-hairline bg-paper p-3">
                  <div className="text-ink-muted">Skipped</div>
                  <div className="mt-0.5 font-display text-xl font-bold text-amber-600 dark:text-amber-400">
                    {paletteCounts.skipped}
                  </div>
                </div>
                <div className="rounded-xl border border-hairline bg-paper p-3">
                  <div className="text-ink-muted">Not visited</div>
                  <div className="mt-0.5 font-display text-xl font-bold text-ink">
                    {paletteCounts.not_visited}
                  </div>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setConfirmOpen(false)}
                  className="rounded-xl border border-hairline bg-paper px-4 py-2.5 text-sm font-medium text-ink"
                >
                  Keep solving
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={submitExam}
                  className="rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-60"
                >
                  {submitting ? 'Submitting...' : 'Confirm & Submit'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Mock Test Setup Screen
  const totalPossibleMarks = plannedQuestions.reduce(
    (sum, q) => sum + q.marks,
    0
  );

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-hairline pb-5">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            MHT-CET Mock Exam
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            Timed Physics + Chemistry + Maths simulation with real question
            palette and auto-submit.
          </p>
        </div>
        {usingDevSeed && (
          <span className="inline-flex flex-wrap items-center gap-1.5 self-start rounded-full border border-accent/30 bg-accent-soft px-3 py-1 font-mono text-[11px] font-medium text-accent">
            <FlaskConical className="h-3.5 w-3.5 shrink-0" />
            <span>Sample bank (33 Qs) · full texts pending</span>
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="min-w-0 space-y-5 rounded-2xl border border-hairline bg-card p-5 sm:p-6 lg:col-span-8">
          <div>
            <span className="block text-xs font-mono uppercase tracking-wider text-ink-muted mb-2.5">
              Choose paper length
            </span>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {[
                {
                  id: 'mini' as const,
                  title: 'Sprint Mock',
                  desc: 'Up to 10 Qs per subject',
                },
                {
                  id: 'medium' as const,
                  title: 'Half CET',
                  desc: 'Up to 25 Qs per subject',
                },
                {
                  id: 'full' as const,
                  title: 'Full CET (150 Qs)',
                  desc: '50 P + 50 C + 50 M · 180 min',
                },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setMockSize(opt.id)}
                  className={`rounded-xl border p-3.5 text-left transition-all ${
                    mockSize === opt.id
                      ? 'border-ink bg-ink text-paper'
                      : 'border-hairline bg-paper text-ink hover:border-ink/30'
                  }`}
                >
                  <div className="text-sm font-bold">{opt.title}</div>
                  <div
                    className={`mt-1 text-xs ${
                      mockSize === opt.id ? 'text-paper/75' : 'text-ink-muted'
                    }`}
                  >
                    {opt.desc}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-3">
            {SUBJECTS.map((sub) => {
              const count = Math.min(perSubjectCap, poolBySubject[sub].length);
              const meta = SUBJECT_META[sub];
              return (
                <div
                  key={sub}
                  className="min-w-0 rounded-xl border border-hairline bg-paper p-3.5"
                >
                  <div className="text-xs font-semibold text-ink break-words">{sub}</div>
                  <div className="mt-1 font-display text-2xl font-bold tabular-nums">
                    {count}
                    <span className="ml-1 text-xs font-normal text-ink-muted">
                      Qs
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-ink-muted">
                    {count * meta.marksPerQ} marks
                  </div>
                </div>
              );
            })}
          </div>

          <ul className="space-y-1.5 rounded-xl border border-hairline bg-paper p-4 text-xs text-ink-muted">
            <li>• Physics &amp; Chemistry carry 1 mark each; Mathematics carries 2 marks each.</li>
            <li>• Zero negative marking — skipping or guessing wrong has 0 penalty.</li>
            <li>• Exam submits automatically when the countdown reaches 00:00.</li>
          </ul>
        </div>

        <div className="min-w-0 flex flex-col justify-between rounded-2xl border border-hairline bg-card p-5 sm:p-6 lg:col-span-4">
          <div>
            <div className="text-xs font-mono uppercase tracking-wider text-ink-muted">
              Paper Summary
            </div>
            <div className="mt-2 font-display text-4xl font-bold tabular-nums">
              {plannedQuestions.length}{' '}
              <span className="text-base font-normal text-ink-muted">Qs</span>
            </div>
            <div className="mt-4 space-y-2 border-t border-hairline pt-4 text-xs text-ink-muted">
              <div className="flex justify-between">
                <span>Maximum marks</span>
                <strong className="font-mono-num text-ink">
                  {totalPossibleMarks}
                </strong>
              </div>
              <div className="flex justify-between">
                <span>Duration</span>
                <strong className="font-mono-num text-ink">
                  {Math.round(plannedSeconds / 60)} min
                </strong>
              </div>
              <div className="flex justify-between">
                <span>Negative marking</span>
                <strong className="text-ink">None</strong>
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={plannedQuestions.length === 0 || starting}
            onClick={startMock}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-white hover:bg-accent-hover transition-colors disabled:opacity-50"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>{starting ? 'Preparing paper...' : 'Start timed mock'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
