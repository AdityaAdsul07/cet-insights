import type { MyChapterStatRow, PyqChapterWeightageRow, Subject } from '@/types/database';

export interface SmartSuggestion {
  id: string;
  kind: 'weak_chapter' | 'high_weightage_weak' | 'high_weightage_untested';
  subject: Subject;
  chapter: string;
  headline: string;
  detail: string;
  accuracyPct?: number;
  attempted?: number;
  pyqCount: number;
  pyqMarks: number;
  recommendedCount: number;
}

const MIN_ATTEMPTS_TO_JUDGE = 10;
const WEAK_ACCURACY_THRESHOLD = 50;

/**
 * Simple rule-based study suggestions:
 * 1. Only judge a chapter after >= 10 attempts.
 * 2. Flag chapters below 50% accuracy.
 * 3. Cross-reference with PYQ weightage to prioritise high-yield weak chapters.
 */
export function buildSmartSuggestions(
  chapterStats: MyChapterStatRow[],
  weightageRows: PyqChapterWeightageRow[]
): SmartSuggestion[] {
  const pyqMap = new Map<
    string,
    { subject: Subject; chapter: string; qCount: number; totalMarks: number }
  >();

  for (const row of weightageRows) {
    const key = `${row.subject}__${row.chapter}`;
    const existing = pyqMap.get(key);
    if (existing) {
      existing.qCount += row.q_count;
      existing.totalMarks += row.total_marks;
    } else {
      pyqMap.set(key, {
        subject: row.subject,
        chapter: row.chapter,
        qCount: row.q_count,
        totalMarks: row.total_marks,
      });
    }
  }

  // Determine top-quartile PYQ weightage threshold (or >= 10 marks across shifts)
  const pyqValues = Array.from(pyqMap.values()).sort(
    (a, b) => b.totalMarks - a.totalMarks
  );
  const topHighYieldSet = new Set(
    pyqValues.slice(0, 15).map((item) => `${item.subject}__${item.chapter}`)
  );

  const suggestions: SmartSuggestion[] = [];
  const statMap = new Map<string, MyChapterStatRow>();

  for (const stat of chapterStats) {
    statMap.set(`${stat.subject}__${stat.chapter}`, stat);
  }

  // 1. Flag judged weak chapters (< 50% accuracy with >= 10 attempts)
  const weakStats = chapterStats
    .filter(
      (s) =>
        s.attempted >= MIN_ATTEMPTS_TO_JUDGE &&
        s.accuracy_pct < WEAK_ACCURACY_THRESHOLD
    )
    .sort((a, b) => {
      const keyA = `${a.subject}__${a.chapter}`;
      const keyB = `${b.subject}__${b.chapter}`;
      const marksA = pyqMap.get(keyA)?.totalMarks ?? 0;
      const marksB = pyqMap.get(keyB)?.totalMarks ?? 0;
      // High PYQ weightage + lowest accuracy first
      return marksB - marksA || a.accuracy_pct - b.accuracy_pct;
    });

  for (const stat of weakStats) {
    const key = `${stat.subject}__${stat.chapter}`;
    const pyq = pyqMap.get(key);
    const isHighWeightage = topHighYieldSet.has(key);
    const recommendedCount = stat.accuracy_pct < 35 ? 20 : 15;
    const roundedAcc = Math.round(stat.accuracy_pct);

    suggestions.push({
      id: `weak-${key}`,
      kind: isHighWeightage ? 'high_weightage_weak' : 'weak_chapter',
      subject: stat.subject,
      chapter: stat.chapter,
      headline: `${stat.chapter}: ${roundedAcc}% accuracy over ${stat.attempted} questions. Try ${recommendedCount} more.`,
      detail: isHighWeightage
        ? `High-yield chapter (${pyq?.qCount ?? 0} PYQs, ${pyq?.totalMarks ?? 0} marks in CET). Fixing this lifts your score fast.`
        : `Average ${stat.avg_time_sec ?? 0}s per question. Focus on concept steps before timing yourself.`,
      accuracyPct: stat.accuracy_pct,
      attempted: stat.attempted,
      pyqCount: pyq?.qCount ?? 0,
      pyqMarks: pyq?.totalMarks ?? 0,
      recommendedCount,
    });
  }

  // 2. Suggest high-PYQ-weightage chapters not yet practiced enough (< 10 attempts)
  for (const pyq of pyqValues.slice(0, 12)) {
    if (suggestions.length >= 6) break;
    const key = `${pyq.subject}__${pyq.chapter}`;
    const stat = statMap.get(key);
    if (stat && stat.attempted >= MIN_ATTEMPTS_TO_JUDGE) continue;

    suggestions.push({
      id: `pyq-${key}`,
      kind: 'high_weightage_untested',
      subject: pyq.subject,
      chapter: pyq.chapter,
      headline: `${pyq.chapter}: ${pyq.qCount} PYQs (${pyq.totalMarks} marks) — ${
        stat ? `only ${stat.attempted} attempted so far` : 'not tested yet'
      }.`,
      detail: `One of the highest-weightage chapters in ${pyq.subject}. Solve at least 10 questions so we can benchmark your accuracy.`,
      accuracyPct: stat?.accuracy_pct,
      attempted: stat?.attempted ?? 0,
      pyqCount: pyq.qCount,
      pyqMarks: pyq.totalMarks,
      recommendedCount: 10,
    });
  }

  return suggestions;
}
