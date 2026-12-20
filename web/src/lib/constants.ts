import type { Difficulty, Subject } from '@/types/database';

export const SUBJECTS: Subject[] = ['Physics', 'Chemistry', 'Mathematics'];
export const DIFFICULTIES: Difficulty[] = ['Easy', 'Medium', 'Hard'];
export const MIN_VALID_ATTEMPT_SEC = 5;

export interface SubjectMeta {
  name: Subject;
  short: string;
  marksPerQ: number;
  color: string;
  darkColor: string;
  softBg: string;
  badgeText: string;
}

export const SUBJECT_META: Record<Subject, SubjectMeta> = {
  Physics: {
    name: 'Physics',
    short: 'PHY',
    marksPerQ: 1,
    color: '#2563EB',
    darkColor: '#3B82F6',
    softBg: 'bg-cobalt-soft text-cobalt border-cobalt/25',
    badgeText: '1 mark / Q',
  },
  Chemistry: {
    name: 'Chemistry',
    short: 'CHEM',
    marksPerQ: 1,
    color: '#0D9488',
    darkColor: '#14B8A6',
    softBg: 'bg-teal-soft text-teal border-teal/25',
    badgeText: '1 mark / Q',
  },
  Mathematics: {
    name: 'Mathematics',
    short: 'MATH',
    marksPerQ: 2,
    color: '#D97706',
    darkColor: '#F59E0B',
    softBg: 'bg-ochre-soft text-ochre border-ochre/25',
    badgeText: '2 marks / Q',
  },
};

export const DIFFICULTY_META: Record<
  Difficulty,
  { color: string; bgClass: string }
> = {
  Easy: {
    color: '#16A34A',
    bgClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  },
  Medium: {
    color: '#EAB308',
    bgClass: 'bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-500/25',
  },
  Hard: {
    color: '#DC2626',
    bgClass: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25',
  },
};
