'use client';

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  Clock,
  FlaskConical,
  Keyboard,
  Play,
  SkipForward,
} from 'lucide-react';
import { DIFFICULTIES, SUBJECTS, SUBJECT_META } from '@/lib/constants';
import {
  createTestSession,
  fetchPlayableCatalog,
  finishTestSession,
  recordAttempt,
} from '@/lib/data-service';
import { DEV_SEED_STORAGE_KEY, isSupabaseConfigured } from '@/lib/supabase/config';
import type {
  Difficulty,
  OptionKey,
  PlayableQuestion,
  Subject,
} from '@/types/database';
import { EmptyQuestionBankState } from '@/components/EmptyQuestionBankState';
import { QuestionSkeleton } from '@/components/Skeletons';
import { QuestionCard } from '@/components/quiz/QuestionCard';

function PracticeFlow() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialSubject = searchParams.get('subject') as Subject | null;
  const initialChapter = searchParams.get('chapter');
  const initialCountParam = Number(searchParams.get('count'));
  const initialCount =
    Number.isFinite(initialCountParam) && initialCountParam > 0
      ? initialCountParam
      : 10;

  const isDevEnv =
    process.env.NODE_ENV === 'development' || !isSupabaseConfigured();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [totalMetadataCount, setTotalMetadataCount] = useState(0);
  const [playablePool, setPlayablePool] = useState<PlayableQuestion[]>([]);
  const [usingDevSeed, setUsingDevSeed] = useState(false);

  // Setup filters
  const [subject, setSubject] = useState<Subject>(
    initialSubject && SUBJECTS.includes(initialSubject)
      ? initialSubject
      : 'Physics'
  );
  const [chapter, setChapter] = useState<string>(initialChapter ?? 'All');
  const [difficulty, setDifficulty] = useState<Difficulty | 'All'>('All');
  const [questionCount, setQuestionCount] = useState<number>(initialCount);

  // Active quiz state
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [quizQuestions, setQuizQuestions] = useState<PlayableQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<OptionKey | null>(null);
  const [answered, setAnswered] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [saving, setSaving] = useState(false);
  const [starting, setStarting] = useState(false);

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
    // Use real DB questions whenever available; fall back to bundled 33 sample questions
    // if DB has no question_text yet unless explicitly disabled.
    const shouldSeed = savedPref !== '0';
    loadCatalog(shouldSeed);
  }, [loadCatalog]);

  function handleLoadDevSeed() {
    window.localStorage.setItem(DEV_SEED_STORAGE_KEY, '1');
    loadCatalog(true);
  }

  // Available chapters for selected subject
  const chaptersForSubject = useMemo(() => {
    const counts = new Map<string, number>();
    for (const q of playablePool) {
      if (q.subject !== subject) continue;
      counts.set(q.chapter, (counts.get(q.chapter) ?? 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [playablePool, subject]);

  const selectedChapterMissingFromPool =
    chapter !== 'All' &&
    !chaptersForSubject.some(([name]) => name === chapter);

  function handleSelectSubject(next: Subject) {
    setSubject(next);
    setChapter('All');
  }

  const matchingQuestions = useMemo(() => {
    return playablePool.filter((q) => {
      if (q.subject !== subject) return false;
      if (chapter !== 'All' && q.chapter !== chapter) return false;
      if (difficulty !== 'All' && q.difficulty !== difficulty) return false;
      return true;
    });
  }, [playablePool, subject, chapter, difficulty]);

  // Per-question timer
  useEffect(() => {
    if (!sessionId || answered) return;
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [sessionId, answered]);

  const currentQuestion = quizQuestions[currentIndex];

  const submitAnswer = useCallback(
    async (option: OptionKey | null) => {
      if (!currentQuestion || answered || saving) return;
      setSaving(true);
      setSelectedOption(option);
      setAnswered(true);

      const isCorrect =
        option !== null && option === currentQuestion.correct_option;

      try {
        await recordAttempt({
          test_id: sessionId,
          q_id: currentQuestion.q_id,
          selected_option: option,
          is_correct: isCorrect,
          time_taken_sec: Math.max(1, elapsedSec),
        });
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setSaving(false);
      }
    },
    [answered, currentQuestion, elapsedSec, saving, sessionId]
  );

  const handleNext = useCallback(async () => {
    if (!sessionId) return;
    if (currentIndex + 1 < quizQuestions.length) {
      setCurrentIndex((i) => i + 1);
      setSelectedOption(null);
      setAnswered(false);
      setElapsedSec(0);
    } else {
      await finishTestSession(sessionId);
      router.push(`/results/${sessionId}`);
    }
  }, [currentIndex, quizQuestions.length, router, sessionId]);

  // Keyboard shortcuts: A/B/C/D to answer, S to skip, N or Enter for next
  useEffect(() => {
    if (!sessionId || !currentQuestion) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      const key = e.key.toUpperCase();
      if (!answered) {
        if (key === 'A' || key === 'B' || key === 'C' || key === 'D') {
          e.preventDefault();
          submitAnswer(key as OptionKey);
        } else if (key === 'S') {
          e.preventDefault();
          submitAnswer(null);
        }
      } else if (key === 'N' || e.key === 'Enter') {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [answered, currentQuestion, handleNext, sessionId, submitAnswer]);

  async function startPractice() {
    if (matchingQuestions.length === 0) return;
    setStarting(true);
    setError(null);
    try {
      const shuffled = [...matchingQuestions]
        .sort(() => Math.random() - 0.5)
        .slice(0, Math.min(questionCount, matchingQuestions.length));

      const test = await createTestSession({
        mode: 'practice',
        subject,
        chapter: chapter === 'All' ? null : chapter,
      });

      setSessionId(test.id);
      setQuizQuestions(shuffled);
      setCurrentIndex(0);
      setSelectedOption(null);
      setAnswered(false);
      setElapsedSec(0);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setStarting(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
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

  // Empty state if no playable questions exist
  if (playablePool.length === 0) {
    return (
      <div className="mx-auto max-w-3xl space-y-5">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            Chapter Practice
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            One question at a time with instant solutions.
          </p>
        </div>
        <EmptyQuestionBankState
          totalMetadataCount={totalMetadataCount}
          subjectLabel={subject}
          chapterLabel={chapter === 'All' ? undefined : chapter}
          canLoadDevSeed={isDevEnv || totalMetadataCount >= 0}
          onLoadDevSeed={handleLoadDevSeed}
        />
      </div>
    );
  }

  // Active Practice Session
  if (sessionId && currentQuestion) {
    const progressPct = ((currentIndex + (answered ? 1 : 0)) / quizQuestions.length) * 100;
    const timerTone =
      elapsedSec >= 90
        ? 'border-rose-500/50 bg-rose-500/10 text-rose-700 dark:text-rose-300'
        : elapsedSec >= 55
          ? 'border-amber-500/50 bg-amber-500/10 text-amber-800 dark:text-amber-300'
          : 'border-hairline bg-card text-ink';

    return (
      <div className="mx-auto max-w-3xl space-y-4">
        {/* Quiz top status bar */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex-1">
            <div className="flex items-center justify-between text-xs text-ink-muted mb-1.5">
              <span>
                {subject} {chapter !== 'All' ? `· ${chapter}` : '· Mixed'}
              </span>
              <span className="font-mono-num">
                {currentIndex + 1} / {quizQuestions.length}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted-surface">
              <div
                className="h-full rounded-full bg-accent transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 font-mono-num text-xs font-semibold transition-colors ${timerTone}`}
          >
            <Clock className="h-3.5 w-3.5" />
            <span>
              {String(Math.floor(elapsedSec / 60)).padStart(2, '0')}:
              {String(elapsedSec % 60).padStart(2, '0')}
            </span>
          </div>
        </div>

        {/* Question card */}
        <AnimatePresence mode="wait">
          <QuestionCard
            key={currentQuestion.q_id}
            question={currentQuestion}
            questionNumber={currentIndex + 1}
            totalQuestions={quizQuestions.length}
            selectedOption={selectedOption}
            showFeedback={answered}
            onSelectOption={(opt) => submitAnswer(opt)}
          />
        </AnimatePresence>

        {/* Bottom action bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="hidden sm:flex items-center gap-2 text-xs text-ink-muted">
            <Keyboard className="h-3.5 w-3.5" />
            <span>
              Keys: <kbd className="rounded bg-muted-surface px-1.5 py-0.5 font-mono">A–D</kbd>{' '}
              answer · <kbd className="rounded bg-muted-surface px-1.5 py-0.5 font-mono">S</kbd>{' '}
              skip · <kbd className="rounded bg-muted-surface px-1.5 py-0.5 font-mono">N</kbd>{' '}
              next
            </span>
          </div>

          <div className="flex w-full sm:w-auto items-center justify-end gap-2.5">
            {!answered ? (
              <button
                type="button"
                onClick={() => submitAnswer(null)}
                disabled={saving}
                className="flex flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl border border-hairline bg-card px-4 py-3 text-sm font-medium text-ink-muted hover:text-ink hover:border-ink/30 transition-colors"
              >
                <SkipForward className="h-4 w-4" />
                <span>Skip question</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleNext}
                className="flex flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-white hover:bg-accent-hover transition-colors"
              >
                <span>
                  {currentIndex + 1 < quizQuestions.length
                    ? 'Next question'
                    : 'View results'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Practice Setup Screen
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-hairline pb-5">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            Practice by chapter
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            Pick your subject and chapter. Get instant explanations and track
            your pace per question.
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
        {/* Left Config */}
        <div className="min-w-0 space-y-5 rounded-2xl border border-hairline bg-card p-5 sm:p-6 lg:col-span-8">
          {/* Step 1: Subject */}
          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-ink-muted mb-2.5">
              1. Choose subject
            </label>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {SUBJECTS.map((sub) => {
                const active = subject === sub;
                const meta = SUBJECT_META[sub];
                return (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => handleSelectSubject(sub)}
                    className={`min-w-0 rounded-xl border p-3 text-left transition-all ${
                      active
                        ? 'border-ink bg-ink text-paper'
                        : 'border-hairline bg-paper text-ink hover:border-ink/30'
                    }`}
                  >
                    <div className="text-sm font-bold break-words">{sub}</div>
                    <div
                      className={`mt-0.5 text-[11px] ${
                        active ? 'text-paper/75' : 'text-ink-muted'
                      }`}
                    >
                      {meta.badgeText}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Chapter */}
          <div>
            <label
              htmlFor="practice-chapter"
              className="block text-xs font-mono uppercase tracking-wider text-ink-muted mb-2"
            >
              2. Choose chapter
            </label>
            <select
              id="practice-chapter"
              value={chapter}
              onChange={(e) => setChapter(e.target.value)}
              className="w-full rounded-xl border border-hairline bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-accent"
            >
              <option value="All">
                All available {subject} chapters (
                {playablePool.filter((q) => q.subject === subject).length} Qs)
              </option>
              {selectedChapterMissingFromPool && (
                <option value={chapter}>
                  {chapter} (0 Qs — text pending)
                </option>
              )}
              {chaptersForSubject.map(([name, cnt]) => (
                <option key={name} value={name}>
                  {name} ({cnt} Qs)
                </option>
              ))}
            </select>
          </div>

          {/* Step 3: Difficulty & Count */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <span className="block text-xs font-mono uppercase tracking-wider text-ink-muted mb-2">
                3. Difficulty
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(['All', ...DIFFICULTIES] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDifficulty(d)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      difficulty === d
                        ? 'border-accent bg-accent text-white'
                        : 'border-hairline bg-paper text-ink-muted hover:text-ink'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-mono uppercase tracking-wider text-ink-muted mb-2">
                4. Question count
              </span>
              <div className="flex flex-wrap gap-1.5">
                {[5, 10, 15, 25].map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setQuestionCount(cnt)}
                    className={`rounded-lg border px-3 py-1.5 font-mono-num text-xs font-semibold transition-colors ${
                      questionCount === cnt
                        ? 'border-ink bg-ink text-paper'
                        : 'border-hairline bg-paper text-ink-muted hover:text-ink'
                    }`}
                  >
                    {cnt} Qs
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Launch Card */}
        <div className="min-w-0 flex flex-col justify-between rounded-2xl border border-hairline bg-card p-5 sm:p-6 lg:col-span-4">
          <div>
            <div className="text-xs font-mono uppercase tracking-wider text-ink-muted">
              Ready in pool
            </div>
            <div className="mt-2 font-display text-4xl font-bold tabular-nums text-ink">
              {matchingQuestions.length}
            </div>
            <p className="mt-1 text-xs text-ink-muted">
              matching questions with verified text &amp; explanations
            </p>

            <div className="mt-5 space-y-2 border-t border-hairline pt-4 text-xs text-ink-muted">
              <div className="flex justify-between">
                <span>Subject</span>
                <strong className="text-ink">{subject}</strong>
              </div>
              <div className="flex justify-between gap-2">
                <span>Chapter</span>
                <strong className="truncate text-ink">{chapter}</strong>
              </div>
              <div className="flex justify-between">
                <span>Marking</span>
                <strong className="text-ink">
                  +{SUBJECT_META[subject].marksPerQ} / 0 wrong
                </strong>
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={matchingQuestions.length === 0 || starting}
            onClick={startPractice}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-50"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>
              {starting
                ? 'Starting...'
                : matchingQuestions.length === 0
                  ? 'No questions match filter'
                  : `Start ${Math.min(questionCount, matchingQuestions.length)} questions`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default function PracticePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl">
          <QuestionSkeleton />
        </div>
      }
    >
      <PracticeFlow />
    </Suspense>
  );
}
