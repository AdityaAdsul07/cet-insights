'use client';

import { CheckCircle2, XCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { MathText } from '@/components/MathText';
import { DIFFICULTY_META, SUBJECT_META } from '@/lib/constants';
import type { OptionKey, PlayableQuestion } from '@/types/database';

const OPTION_KEYS: OptionKey[] = ['A', 'B', 'C', 'D'];

interface QuestionCardProps {
  question: PlayableQuestion;
  questionNumber: number;
  totalQuestions: number;
  selectedOption: OptionKey | null;
  /** When true, locks options and reveals right/wrong styling + explanation. */
  showFeedback: boolean;
  onSelectOption: (option: OptionKey) => void;
}

export function QuestionCard({
  question,
  questionNumber,
  totalQuestions,
  selectedOption,
  showFeedback,
  onSelectOption,
}: QuestionCardProps) {
  const subMeta = SUBJECT_META[question.subject];
  const optionsMap: Record<OptionKey, string> = {
    A: question.option_a,
    B: question.option_b,
    C: question.option_c,
    D: question.option_d,
  };

  return (
    <motion.div
      key={question.q_id}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.22 }}
      className="rounded-2xl border border-hairline bg-card p-5 sm:p-7"
    >
      {/* Question metadata bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-hairline">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono-num text-xs font-semibold text-ink">
            Q{questionNumber}
            <span className="text-ink-muted font-normal">/{totalQuestions}</span>
          </span>
          <span
            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${subMeta.softBg}`}
          >
            {question.subject} · {question.marks}{' '}
            {question.marks === 1 ? 'mark' : 'marks'}
          </span>
          {question.difficulty && (
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                DIFFICULTY_META[question.difficulty].bgClass
              }`}
            >
              {question.difficulty}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 text-[11px] font-mono text-ink-muted">
          <span>{question.chapter}</span>
          <span>·</span>
          <span>
            {question.year}
            {question.shift ? ` S${question.shift}` : ''}
          </span>
        </div>
      </div>

      {/* Diagram if present */}
      {question.has_diagram && question.image_url && (
        <div className="mt-5 overflow-hidden rounded-xl border border-hairline bg-paper p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={question.image_url}
            alt={`Diagram for ${question.q_id}`}
            className="mx-auto max-h-56 w-auto object-contain"
          />
        </div>
      )}

      {/* Question stem */}
      <div className="mt-5 min-w-0 break-words text-[15px] sm:text-base leading-relaxed text-ink">
        <MathText text={question.question_text} />
      </div>

      {/* Options */}
      <div className="mt-6 space-y-2.5" role="radiogroup" aria-label="Answer options">
        {OPTION_KEYS.map((key) => {
          const isSelected = selectedOption === key;
          const isCorrectOption = question.correct_option === key;

          let containerClass =
            'border-hairline bg-paper hover:border-ink/40 hover:bg-muted-surface/50';
          let badgeClass = 'border-hairline bg-card text-ink-muted';

          if (showFeedback) {
            if (isCorrectOption) {
              containerClass =
                'border-emerald-600/60 bg-emerald-500/10 text-ink';
              badgeClass = 'border-emerald-600 bg-emerald-600 text-white';
            } else if (isSelected && !isCorrectOption) {
              containerClass = 'border-rose-600/60 bg-rose-500/10 text-ink';
              badgeClass = 'border-rose-600 bg-rose-600 text-white';
            } else {
              containerClass = 'border-hairline bg-paper opacity-65';
            }
          } else if (isSelected) {
            containerClass = 'border-accent bg-accent-soft ring-1 ring-accent';
            badgeClass = 'border-accent bg-accent text-white';
          }

          return (
            <button
              key={key}
              type="button"
              disabled={showFeedback}
              onClick={() => onSelectOption(key)}
              role="radio"
              aria-checked={isSelected}
              className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-left text-sm transition-all active:scale-[0.995] disabled:cursor-default ${containerClass}`}
            >
              <div className="flex min-w-0 items-start gap-3">
                <span
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border font-mono text-xs font-bold transition-colors ${badgeClass}`}
                >
                  {key}
                </span>
                <span className="min-w-0 break-words leading-relaxed">
                  <MathText text={optionsMap[key]} />
                </span>
              </div>

              {showFeedback && isCorrectOption && (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              )}
              {showFeedback && isSelected && !isCorrectOption && (
                <XCircle className="h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
              )}
            </button>
          );
        })}
      </div>

      {/* Instant explanation */}
      {showFeedback && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="mt-5 rounded-xl border border-hairline bg-muted-surface/70 p-4"
        >
          <div className="flex items-center justify-between text-xs font-semibold">
            <span
              className={
                selectedOption === question.correct_option
                  ? 'text-emerald-700 dark:text-emerald-300'
                  : selectedOption === null
                    ? 'text-amber-700 dark:text-amber-300'
                    : 'text-rose-700 dark:text-rose-300'
              }
            >
              {selectedOption === question.correct_option
                ? `Correct · +${question.marks} mark${question.marks > 1 ? 's' : ''}`
                : selectedOption === null
                  ? `Skipped · Answer is ${question.correct_option}`
                  : `Incorrect · Correct answer is ${question.correct_option}`}
            </span>
            <span className="font-mono text-[11px] text-ink-muted">
              {question.q_id}
            </span>
          </div>
          {question.explanation && (
            <p className="mt-2 text-sm leading-relaxed text-ink">
              <MathText text={question.explanation} />
            </p>
          )}
        </motion.div>
      )}
    </motion.div>
  );
}
