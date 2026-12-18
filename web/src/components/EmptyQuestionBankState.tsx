'use client';

import Link from 'next/link';
import { BookOpen, FlaskConical, BarChart3 } from 'lucide-react';

interface EmptyQuestionBankStateProps {
  totalMetadataCount: number;
  subjectLabel?: string;
  chapterLabel?: string;
  canLoadDevSeed: boolean;
  onLoadDevSeed?: () => void;
}

export function EmptyQuestionBankState({
  totalMetadataCount,
  subjectLabel,
  chapterLabel,
  canLoadDevSeed,
  onLoadDevSeed,
}: EmptyQuestionBankStateProps) {
  return (
    <div className="rounded-2xl border border-hairline bg-card p-6 sm:p-8">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-xl space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-hairline bg-muted-surface px-3 py-1 font-mono text-xs text-ink-muted">
            <BookOpen className="h-3.5 w-3.5 text-accent" />
            <span>Question bank is being filled</span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight">
            {chapterLabel
              ? `No full question text in ${chapterLabel} yet`
              : subjectLabel && subjectLabel !== 'All'
                ? `${subjectLabel} question text is being added`
                : 'Real question texts are being added'}
          </h2>
          <p className="text-sm leading-relaxed text-ink-muted">
            We already have{' '}
            <span className="font-mono-num font-semibold text-ink">
              {totalMetadataCount}
            </span>{' '}
            PYQ answer keys, chapters, and explanations mapped in the database.
            Questions without <code className="rounded bg-muted-surface px-1.5 py-0.5 font-mono text-xs">question_text</code>{' '}
            are hidden automatically so you never get a blank card during a test.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            {canLoadDevSeed && onLoadDevSeed && (
              <button
                type="button"
                onClick={onLoadDevSeed}
                className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
              >
                <FlaskConical className="h-4 w-4" />
                <span>Load 33 dev sample questions</span>
              </button>
            )}
            <Link
              href="/insights"
              className="inline-flex items-center gap-2 rounded-xl border border-hairline bg-paper px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:border-ink/30"
            >
              <BarChart3 className="h-4 w-4 text-ink-muted" />
              <span>Explore PYQ Insights</span>
            </Link>
          </div>
        </div>

        <div className="shrink-0 rounded-xl border border-dashed border-hairline bg-paper p-4 sm:w-56">
          <p className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
            Why this happens
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
            The Insights charts work right away from chapter &amp; year tags.
            Practice and Mock Test unlock as soon as question text rows are uploaded.
          </p>
        </div>
      </div>
    </div>
  );
}
