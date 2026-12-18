export type Subject = 'Physics' | 'Chemistry' | 'Mathematics';
export type Difficulty = 'Easy' | 'Medium' | 'Hard';
export type OptionKey = 'A' | 'B' | 'C' | 'D';
export type TestMode = 'practice' | 'mock';

export interface QuestionRow {
  q_id: string;
  year: number;
  exam_date: string | null;
  shift: number | null;
  subject: Subject;
  q_no: number | null;
  chapter: string;
  difficulty: Difficulty | null;
  marks: number;
  correct_option: OptionKey | null;
  answer_status: string | null;
  has_diagram: boolean;
  image_url: string | null;
  question_text: string | null;
  option_a: string | null;
  option_b: string | null;
  option_c: string | null;
  option_d: string | null;
  explanation: string | null;
  answer_source: string | null;
  is_active: boolean;
}

/** A question verified to have full text, all 4 options, and a valid answer key. */
export interface PlayableQuestion extends QuestionRow {
  question_text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_option: OptionKey;
}

export interface TestRow {
  id: string;
  user_id: string;
  mode: TestMode;
  subject: string | null;
  chapter: string | null;
  started_at: string;
  finished_at: string | null;
}

export interface AttemptRow {
  id: number;
  user_id: string;
  test_id: string | null;
  q_id: string;
  selected_option: OptionKey | null;
  is_correct: boolean;
  time_taken_sec: number | null;
  created_at: string;
}

export interface MyChapterStatRow {
  user_id: string;
  subject: Subject;
  chapter: string;
  attempted: number;
  correct: number;
  accuracy_pct: number;
  avg_time_sec: number | null;
}

export interface PyqChapterWeightageRow {
  year: number;
  subject: Subject;
  chapter: string;
  q_count: number;
  total_marks: number;
}

export function isPlayableQuestion(q: QuestionRow): q is PlayableQuestion {
  return (
    q.is_active &&
    Boolean(q.question_text && q.question_text.trim()) &&
    Boolean(q.option_a && q.option_a.trim()) &&
    Boolean(q.option_b && q.option_b.trim()) &&
    Boolean(q.option_c && q.option_c.trim()) &&
    Boolean(q.option_d && q.option_d.trim()) &&
    (q.correct_option === 'A' ||
      q.correct_option === 'B' ||
      q.correct_option === 'C' ||
      q.correct_option === 'D')
  );
}
