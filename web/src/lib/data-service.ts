import { createClient } from '@/lib/supabase/client';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { buildWeightageFromQuestions } from '@/lib/analytics';
import {
  DEV_QUESTION_PATCHES,
  getDevSeedQuestions,
  getSnapshotQuestions,
} from '@/lib/dev-seed';
import {
  computeLocalChapterStats,
  createLocalTest,
  finishLocalTest,
  getLocalAttempts,
  getLocalTests,
  saveLocalAttempt,
  saveLocalAttemptsBatch,
} from '@/lib/local-store';
import {
  isPlayableQuestion,
  type AttemptRow,
  type MyChapterStatRow,
  type OptionKey,
  type PlayableQuestion,
  type PyqChapterWeightageRow,
  type QuestionRow,
  type TestMode,
  type TestRow,
} from '@/types/database';

export async function fetchInsightsData(): Promise<{
  weightage: PyqChapterWeightageRow[];
  questions: QuestionRow[];
  source: 'supabase' | 'snapshot';
}> {
  const supabase = createClient();
  if (!supabase || !isSupabaseConfigured()) {
    const questions = getSnapshotQuestions().filter((q) => q.is_active);
    return {
      weightage: buildWeightageFromQuestions(questions),
      questions,
      source: 'snapshot',
    };
  }

  const [{ data: weightage, error: wErr }, { data: questions, error: qErr }] =
    await Promise.all([
      supabase.from('pyq_chapter_weightage').select('*'),
      supabase
        .from('questions')
        .select(
          'q_id, year, exam_date, shift, subject, q_no, chapter, difficulty, marks, has_diagram, is_active'
        )
        .eq('is_active', true),
    ]);

  if (wErr) throw new Error(wErr.message);
  if (qErr) throw new Error(qErr.message);

  return {
    weightage: (weightage ?? []) as PyqChapterWeightageRow[],
    questions: (questions ?? []) as QuestionRow[],
    source: 'supabase',
  };
}

export async function fetchPlayableCatalog(useDevSeed: boolean): Promise<{
  totalMetadataCount: number;
  playableQuestions: PlayableQuestion[];
  usingDevSeed: boolean;
}> {
  const supabase = createClient();
  if (!supabase || !isSupabaseConfigured()) {
    const snapshot = getSnapshotQuestions().filter((q) => q.is_active);
    return {
      totalMetadataCount: snapshot.length,
      playableQuestions: useDevSeed ? getDevSeedQuestions() : [],
      usingDevSeed: useDevSeed,
    };
  }

  const [{ count }, { data: rawPlayable, error }] = await Promise.all([
    supabase
      .from('questions')
      .select('q_id', { count: 'exact', head: true })
      .eq('is_active', true),
    supabase
      .from('questions')
      .select('*')
      .eq('is_active', true)
      .not('question_text', 'is', null)
      .not('option_a', 'is', null)
      .not('option_b', 'is', null)
      .not('option_c', 'is', null)
      .not('option_d', 'is', null)
      .not('correct_option', 'is', null),
  ]);

  if (error) throw new Error(error.message);

  const playable = ((rawPlayable ?? []) as QuestionRow[]).filter(
    isPlayableQuestion
  );

  if (
    playable.length === 0 &&
    useDevSeed &&
    process.env.NODE_ENV === 'development'
  ) {
    // Only in development when real DB has null question_text: overlay dev seed patches
    // onto matching real DB rows so q_id foreign keys remain valid if rows exist.
    const seedIds = Object.keys(DEV_QUESTION_PATCHES);
    const { data: baseRows } = await supabase
      .from('questions')
      .select('*')
      .in('q_id', seedIds);

    if (baseRows && baseRows.length > 0) {
      const overlaid = (baseRows as QuestionRow[])
        .map((r) => {
          const patch = DEV_QUESTION_PATCHES[r.q_id];
          if (!patch) return r;
          return {
            ...r,
            question_text: patch.question_text,
            option_a: patch.option_a,
            option_b: patch.option_b,
            option_c: patch.option_c,
            option_d: patch.option_d,
            image_url: patch.image_url ?? r.image_url,
          };
        })
        .filter(isPlayableQuestion);

      if (overlaid.length > 0) {
        return {
          totalMetadataCount: count ?? overlaid.length,
          playableQuestions: overlaid,
          usingDevSeed: true,
        };
      }
    }

    return {
      totalMetadataCount: count ?? 0,
      playableQuestions: getDevSeedQuestions(),
      usingDevSeed: true,
    };
  }

  return {
    totalMetadataCount: count ?? 0,
    playableQuestions: playable,
    usingDevSeed: false,
  };
}

export async function createTestSession(params: {
  mode: TestMode;
  subject: string | null;
  chapter: string | null;
}): Promise<TestRow> {
  const supabase = createClient();
  if (!supabase || !isSupabaseConfigured()) {
    return createLocalTest(params);
  }

  const { data, error } = await supabase
    .from('tests')
    .insert({
      mode: params.mode,
      subject: params.subject,
      chapter: params.chapter,
    })
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as TestRow;
}

export async function finishTestSession(testId: string): Promise<void> {
  const supabase = createClient();
  if (!supabase || !isSupabaseConfigured()) {
    finishLocalTest(testId);
    return;
  }

  const { error } = await supabase
    .from('tests')
    .update({ finished_at: new Date().toISOString() })
    .eq('id', testId);

  if (error) throw new Error(error.message);
}

export async function recordAttempt(params: {
  test_id: string | null;
  q_id: string;
  selected_option: OptionKey | null;
  is_correct: boolean;
  time_taken_sec: number | null;
}): Promise<void> {
  const supabase = createClient();
  if (!supabase || !isSupabaseConfigured()) {
    saveLocalAttempt(params);
    return;
  }

  const { error } = await supabase.from('attempts').insert({
    test_id: params.test_id,
    q_id: params.q_id,
    selected_option: params.selected_option,
    is_correct: params.is_correct,
    time_taken_sec: params.time_taken_sec,
  });

  if (error) throw new Error(error.message);
}

export async function recordAttemptsBatch(
  items: Array<{
    test_id: string | null;
    q_id: string;
    selected_option: OptionKey | null;
    is_correct: boolean;
    time_taken_sec: number | null;
  }>
): Promise<void> {
  if (items.length === 0) return;
  const supabase = createClient();
  if (!supabase || !isSupabaseConfigured()) {
    saveLocalAttemptsBatch(items);
    return;
  }

  const { error } = await supabase.from('attempts').insert(items);
  if (error) throw new Error(error.message);
}

export interface TestResultPayload {
  test: TestRow | null;
  attempts: AttemptRow[];
  questionsById: Record<string, QuestionRow>;
}

export async function fetchTestResults(testId: string): Promise<TestResultPayload> {
  const supabase = createClient();
  if (!supabase || !isSupabaseConfigured()) {
    const tests = getLocalTests();
    const test = tests.find((t) => t.id === testId) ?? null;
    const attempts = getLocalAttempts().filter((a) => a.test_id === testId);
    const snapshot = getSnapshotQuestions();
    const devSeedMap = new Map(getDevSeedQuestions().map((q) => [q.q_id, q]));
    const questionsById: Record<string, QuestionRow> = {};
    for (const q of snapshot) {
      questionsById[q.q_id] = devSeedMap.get(q.q_id) ?? q;
    }
    return { test, attempts, questionsById };
  }

  const [{ data: test, error: tErr }, { data: attempts, error: aErr }] =
    await Promise.all([
      supabase.from('tests').select('*').eq('id', testId).maybeSingle(),
      supabase
        .from('attempts')
        .select('*')
        .eq('test_id', testId)
        .order('id', { ascending: true }),
    ]);

  if (tErr) throw new Error(tErr.message);
  if (aErr) throw new Error(aErr.message);

  const attemptList = (attempts ?? []) as AttemptRow[];
  const qIds = Array.from(new Set(attemptList.map((a) => a.q_id)));
  const questionsById: Record<string, QuestionRow> = {};

  if (qIds.length > 0) {
    const { data: qRows, error: qErr } = await supabase
      .from('questions')
      .select('*')
      .in('q_id', qIds);
    if (qErr) throw new Error(qErr.message);
    for (const q of (qRows ?? []) as QuestionRow[]) {
      // Overlay dev text in development if question_text is still null
      const patch =
        process.env.NODE_ENV === 'development'
          ? DEV_QUESTION_PATCHES[q.q_id]
          : undefined;
      questionsById[q.q_id] =
        !q.question_text && patch
          ? {
              ...q,
              question_text: patch.question_text,
              option_a: patch.option_a,
              option_b: patch.option_b,
              option_c: patch.option_c,
              option_d: patch.option_d,
              image_url: patch.image_url ?? q.image_url,
            }
          : q;
    }
  }

  return {
    test: (test as TestRow | null) ?? null,
    attempts: attemptList,
    questionsById,
  };
}

export interface DashboardPayload {
  chapterStats: MyChapterStatRow[];
  attempts: AttemptRow[];
  tests: TestRow[];
  weightage: PyqChapterWeightageRow[];
  questionsById: Record<string, QuestionRow>;
  isLocalMode: boolean;
}

export async function fetchDashboardData(): Promise<DashboardPayload> {
  const supabase = createClient();
  if (!supabase || !isSupabaseConfigured()) {
    const snapshot = getSnapshotQuestions().filter((q) => q.is_active);
    const qMap = new Map(snapshot.map((q) => [q.q_id, q]));
    const attempts = getLocalAttempts();
    const tests = getLocalTests();
    const chapterStats = computeLocalChapterStats(attempts, qMap);
    const weightage = buildWeightageFromQuestions(snapshot);
    return {
      chapterStats,
      attempts,
      tests,
      weightage,
      questionsById: Object.fromEntries(qMap.entries()),
      isLocalMode: true,
    };
  }

  const [
    { data: chapterStats, error: sErr },
    { data: attempts, error: aErr },
    { data: tests, error: tErr },
    { data: weightage, error: wErr },
    { data: questions, error: qErr },
  ] = await Promise.all([
    supabase.from('my_chapter_stats').select('*'),
    supabase
      .from('attempts')
      .select('*')
      .order('created_at', { ascending: true }),
    supabase
      .from('tests')
      .select('*')
      .order('started_at', { ascending: false })
      .limit(20),
    supabase.from('pyq_chapter_weightage').select('*'),
    supabase
      .from('questions')
      .select('q_id, year, subject, chapter, difficulty, marks, is_active')
      .eq('is_active', true),
  ]);

  if (sErr) throw new Error(sErr.message);
  if (aErr) throw new Error(aErr.message);
  if (tErr) throw new Error(tErr.message);
  if (wErr) throw new Error(wErr.message);
  if (qErr) throw new Error(qErr.message);

  const questionsById: Record<string, QuestionRow> = {};
  for (const q of (questions ?? []) as QuestionRow[]) {
    questionsById[q.q_id] = q;
  }

  return {
    chapterStats: (chapterStats ?? []) as MyChapterStatRow[],
    attempts: (attempts ?? []) as AttemptRow[],
    tests: (tests ?? []) as TestRow[],
    weightage: (weightage ?? []) as PyqChapterWeightageRow[],
    questionsById,
    isLocalMode: false,
  };
}
