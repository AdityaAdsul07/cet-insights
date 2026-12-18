import type {
  Difficulty,
  PyqChapterWeightageRow,
  QuestionRow,
  Subject,
} from '@/types/database';
import { SUBJECTS } from './constants';

export interface ChapterAggregate {
  subject: Subject;
  chapter: string;
  totalQuestions: number;
  totalMarks: number;
  byYear: Record<number, { q_count: number; total_marks: number }>;
  sharePct: number;
}

export interface YearComparisonPoint {
  subject: Subject;
  [key: string]: string | number;
}

export interface DifficultyMixPoint {
  difficulty: Difficulty;
  count: number;
  marks: number;
  pct: number;
}

export interface MarksDistributionPoint {
  subject: Subject;
  marksPerQ: number;
  questions: number;
  totalMarks: number;
  shareOfPaperPct: number;
}

export function buildWeightageFromQuestions(
  questions: QuestionRow[]
): PyqChapterWeightageRow[] {
  const map = new Map<string, PyqChapterWeightageRow>();
  for (const q of questions) {
    if (!q.is_active) continue;
    const key = `${q.year}__${q.subject}__${q.chapter}`;
    const existing = map.get(key);
    if (existing) {
      existing.q_count += 1;
      existing.total_marks += q.marks;
    } else {
      map.set(key, {
        year: q.year,
        subject: q.subject,
        chapter: q.chapter,
        q_count: 1,
        total_marks: q.marks,
      });
    }
  }
  return Array.from(map.values());
}

export function getAvailableYears(rows: PyqChapterWeightageRow[]): number[] {
  return Array.from(new Set(rows.map((r) => r.year))).sort((a, b) => a - b);
}

export function aggregateChapters(
  rows: PyqChapterWeightageRow[],
  subjectFilter: Subject | 'All',
  yearFilter: number | 'All'
): ChapterAggregate[] {
  const filtered = rows.filter((r) => {
    if (subjectFilter !== 'All' && r.subject !== subjectFilter) return false;
    if (yearFilter !== 'All' && r.year !== yearFilter) return false;
    return true;
  });

  const totalPoolQuestions = filtered.reduce((sum, r) => sum + r.q_count, 0);
  const byChapter = new Map<string, ChapterAggregate>();

  for (const r of filtered) {
    const key = `${r.subject}__${r.chapter}`;
    const existing = byChapter.get(key);
    if (existing) {
      existing.totalQuestions += r.q_count;
      existing.totalMarks += r.total_marks;
      existing.byYear[r.year] = {
        q_count: (existing.byYear[r.year]?.q_count ?? 0) + r.q_count,
        total_marks: (existing.byYear[r.year]?.total_marks ?? 0) + r.total_marks,
      };
    } else {
      byChapter.set(key, {
        subject: r.subject,
        chapter: r.chapter,
        totalQuestions: r.q_count,
        totalMarks: r.total_marks,
        byYear: {
          [r.year]: { q_count: r.q_count, total_marks: r.total_marks },
        },
        sharePct: 0,
      });
    }
  }

  return Array.from(byChapter.values())
    .map((item) => ({
      ...item,
      sharePct:
        totalPoolQuestions > 0
          ? Math.round((item.totalQuestions / totalPoolQuestions) * 1000) / 10
          : 0,
    }))
    .sort((a, b) => b.totalQuestions - a.totalQuestions || b.totalMarks - a.totalMarks);
}

export function getTopRepeatedChapters(
  rows: PyqChapterWeightageRow[],
  subjectFilter: Subject | 'All',
  yearFilter: number | 'All',
  limit = 10
): ChapterAggregate[] {
  return aggregateChapters(rows, subjectFilter, yearFilter).slice(0, limit);
}

export function getYearComparisonByChapter(
  rows: PyqChapterWeightageRow[],
  subjectFilter: Subject | 'All',
  years: number[],
  limit = 8
): Array<{ chapter: string; subject: Subject } & Record<string, number | string>> {
  const top = aggregateChapters(rows, subjectFilter, 'All').slice(0, limit);
  return top.map((ch) => {
    const point: { chapter: string; subject: Subject } & Record<string, number | string> = {
      chapter: ch.chapter,
      subject: ch.subject,
    };
    for (const y of years) {
      point[`y${y}`] = ch.byYear[y]?.q_count ?? 0;
    }
    return point;
  });
}

export function getDifficultyMix(
  questions: QuestionRow[],
  subjectFilter: Subject | 'All',
  yearFilter: number | 'All'
): DifficultyMixPoint[] {
  const filtered = questions.filter((q) => {
    if (!q.is_active) return false;
    if (subjectFilter !== 'All' && q.subject !== subjectFilter) return false;
    if (yearFilter !== 'All' && q.year !== yearFilter) return false;
    return true;
  });

  const total = filtered.length;
  const order: Difficulty[] = ['Easy', 'Medium', 'Hard'];

  return order.map((diff) => {
    const matching = filtered.filter((q) => q.difficulty === diff);
    const count = matching.length;
    const marks = matching.reduce((s, q) => s + q.marks, 0);
    return {
      difficulty: diff,
      count,
      marks,
      pct: total > 0 ? Math.round((count / total) * 1000) / 10 : 0,
    };
  });
}

export function getMarksDistribution(
  questions: QuestionRow[],
  yearFilter: number | 'All'
): MarksDistributionPoint[] {
  const filtered = questions.filter((q) => {
    if (!q.is_active) return false;
    if (yearFilter !== 'All' && q.year !== yearFilter) return false;
    return true;
  });

  const grandTotalMarks = filtered.reduce((s, q) => s + q.marks, 0);

  return SUBJECTS.map((subject) => {
    const subQs = filtered.filter((q) => q.subject === subject);
    const totalMarks = subQs.reduce((s, q) => s + q.marks, 0);
    const marksPerQ = subject === 'Mathematics' ? 2 : 1;
    return {
      subject,
      marksPerQ,
      questions: subQs.length,
      totalMarks,
      shareOfPaperPct:
        grandTotalMarks > 0
          ? Math.round((totalMarks / grandTotalMarks) * 1000) / 10
          : 0,
    };
  });
}
