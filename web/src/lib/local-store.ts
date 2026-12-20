import type {
  AttemptRow,
  MyChapterStatRow,
  OptionKey,
  QuestionRow,
  TestMode,
  TestRow,
} from '@/types/database';
import { MIN_VALID_ATTEMPT_SEC } from './constants';
import { getSnapshotQuestions } from './dev-seed';

const TESTS_KEY = 'cet_insight_local_tests';
const ATTEMPTS_KEY = 'cet_insight_local_attempts';

function safeRead<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in preview
  }
}

export function getLocalTests(): TestRow[] {
  return safeRead<TestRow[]>(TESTS_KEY, []);
}

export function getLocalAttempts(): AttemptRow[] {
  return safeRead<AttemptRow[]>(ATTEMPTS_KEY, []);
}

export function createLocalTest(params: {
  mode: TestMode;
  subject: string | null;
  chapter: string | null;
}): TestRow {
  const tests = getLocalTests();
  const test: TestRow = {
    id: crypto.randomUUID(),
    user_id: 'dev-preview-user',
    mode: params.mode,
    subject: params.subject,
    chapter: params.chapter,
    started_at: new Date().toISOString(),
    finished_at: null,
  };
  safeWrite(TESTS_KEY, [test, ...tests]);
  return test;
}

export function finishLocalTest(testId: string): void {
  const tests = getLocalTests();
  const updated = tests.map((t) =>
    t.id === testId ? { ...t, finished_at: new Date().toISOString() } : t
  );
  safeWrite(TESTS_KEY, updated);
}

export function saveLocalAttempt(params: {
  test_id: string | null;
  q_id: string;
  selected_option: OptionKey | null;
  is_correct: boolean;
  time_taken_sec: number | null;
}): AttemptRow {
  const attempts = getLocalAttempts();
  const nextId =
    attempts.length > 0 ? Math.max(...attempts.map((a) => a.id)) + 1 : 1;
  const row: AttemptRow = {
    id: nextId,
    user_id: 'dev-preview-user',
    test_id: params.test_id,
    q_id: params.q_id,
    selected_option: params.selected_option,
    is_correct: params.is_correct,
    time_taken_sec: params.time_taken_sec,
    created_at: new Date().toISOString(),
  };
  safeWrite(ATTEMPTS_KEY, [...attempts, row]);
  return row;
}

export function saveLocalAttemptsBatch(
  items: Array<{
    test_id: string | null;
    q_id: string;
    selected_option: OptionKey | null;
    is_correct: boolean;
    time_taken_sec: number | null;
  }>
): AttemptRow[] {
  const existing = getLocalAttempts();
  let nextId =
    existing.length > 0 ? Math.max(...existing.map((a) => a.id)) + 1 : 1;
  const created = items.map((item) => ({
    id: nextId++,
    user_id: 'dev-preview-user',
    test_id: item.test_id,
    q_id: item.q_id,
    selected_option: item.selected_option,
    is_correct: item.is_correct,
    time_taken_sec: item.time_taken_sec,
    created_at: new Date().toISOString(),
  }));
  safeWrite(ATTEMPTS_KEY, [...existing, ...created]);
  return created;
}

export function computeLocalChapterStats(
  attempts: AttemptRow[],
  questionLookup: Map<string, QuestionRow>
): MyChapterStatRow[] {
  const groups = new Map<
    string,
    {
      subject: QuestionRow['subject'];
      chapter: string;
      attempted: number;
      correct: number;
      totalTime: number;
      timeCount: number;
    }
  >();

  for (const a of attempts) {
    if (
      typeof a.time_taken_sec === 'number' &&
      a.time_taken_sec < MIN_VALID_ATTEMPT_SEC
    ) {
      continue;
    }
    const q = questionLookup.get(a.q_id);
    if (!q) continue;
    const key = `${q.subject}__${q.chapter}`;
    const g = groups.get(key) ?? {
      subject: q.subject,
      chapter: q.chapter,
      attempted: 0,
      correct: 0,
      totalTime: 0,
      timeCount: 0,
    };
    g.attempted += 1;
    if (a.is_correct) g.correct += 1;
    if (typeof a.time_taken_sec === 'number') {
      g.totalTime += a.time_taken_sec;
      g.timeCount += 1;
    }
    groups.set(key, g);
  }

  return Array.from(groups.values()).map((g) => ({
    user_id: 'dev-preview-user',
    subject: g.subject,
    chapter: g.chapter,
    attempted: g.attempted,
    correct: g.correct,
    accuracy_pct: Math.round((1000 * g.correct) / g.attempted) / 10,
    avg_time_sec:
      g.timeCount > 0
        ? Math.round((10 * g.totalTime) / g.timeCount) / 10
        : null,
  }));
}

/**
 * Seeds realistic sample attempts across 7 days so students/devs can test
 * Dashboard analytics, Smart Suggestions (>= 10 attempts rule), and Results immediately.
 */
export function seedSampleDevAttempts(): void {
  const snapshot = getSnapshotQuestions().filter((q) => q.is_active);
  const now = Date.now();
  const dayMs = 86400 * 1000;

  const pickByChapter = (chapter: string) =>
    snapshot.filter((q) => q.chapter === chapter);

  const thermoQs = pickByChapter('Chemical Thermodynamics');
  const electroQs = pickByChapter('Electrostatics');
  const lineQs = pickByChapter('Line and Plane');
  const trigQs = pickByChapter('Trigonometric Functions');
  const fluidsQs = pickByChapter('Mechanical Properties of Fluids');

  const sampleTests: TestRow[] = [
    {
      id: 'demo-mock-001',
      user_id: 'dev-preview-user',
      mode: 'mock',
      subject: null,
      chapter: null,
      started_at: new Date(now - 2 * dayMs).toISOString(),
      finished_at: new Date(now - 2 * dayMs + 2400 * 1000).toISOString(),
    },
    {
      id: 'demo-practice-001',
      user_id: 'dev-preview-user',
      mode: 'practice',
      subject: 'Chemistry',
      chapter: 'Chemical Thermodynamics',
      started_at: new Date(now - 1 * dayMs).toISOString(),
      finished_at: new Date(now - 1 * dayMs + 900 * 1000).toISOString(),
    },
  ];

  const attempts: AttemptRow[] = [];
  let id = 1;

  const pushSeries = (
    pool: QuestionRow[],
    count: number,
    correctTarget: number,
    daysAgo: number,
    testId: string | null,
    avgSec: number
  ) => {
    for (let i = 0; i < count; i++) {
      const q = pool[i % pool.length];
      if (!q || !q.correct_option) continue;
      const isCorrect = i < correctTarget;
      const wrongOpts: OptionKey[] = (['A', 'B', 'C', 'D'] as OptionKey[]).filter(
        (o) => o !== q.correct_option
      );
      attempts.push({
        id: id++,
        user_id: 'dev-preview-user',
        test_id: testId,
        q_id: q.q_id,
        selected_option: isCorrect ? q.correct_option : wrongOpts[i % 3],
        is_correct: isCorrect,
        time_taken_sec: avgSec + ((i * 7) % 24) - 8,
        created_at: new Date(now - daysAgo * dayMs + i * 95000).toISOString(),
      });
    }
  };

  // Chemical Thermodynamics: 12 attempts, 4 correct (33.3%) -> triggers Weak + High Weightage rule!
  pushSeries(thermoQs, 12, 4, 1, 'demo-practice-001', 64);
  // Electrostatics: 14 attempts, 6 correct (42.9%) -> triggers Weak + High Weightage rule!
  pushSeries(electroQs, 14, 6, 2, 'demo-mock-001', 58);
  // Line and Plane: 12 attempts, 10 correct (83.3%) -> strong chapter!
  pushSeries(lineQs, 12, 10, 3, null, 72);
  // Trigonometric Functions: 10 attempts, 8 correct (80%) -> strong chapter!
  pushSeries(trigQs, 10, 8, 4, null, 55);
  // Fluids: 6 attempts, 2 correct (33.3%) -> under 10 attempts, so NOT judged weak yet!
  pushSeries(fluidsQs, 6, 2, 5, null, 61);

  safeWrite(TESTS_KEY, sampleTests);
  safeWrite(ATTEMPTS_KEY, attempts);
}

export function clearLocalHistory(): void {
  safeWrite(TESTS_KEY, []);
  safeWrite(ATTEMPTS_KEY, []);
}
