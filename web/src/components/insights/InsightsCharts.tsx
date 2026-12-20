'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowUpRight } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  ChapterAggregate,
  DifficultyMixPoint,
  MarksDistributionPoint,
} from '@/lib/analytics';
import { DIFFICULTY_META, SUBJECT_META } from '@/lib/constants';
import { useTheme } from '@/components/ThemeProvider';
import type { Subject } from '@/types/database';

interface TooltipPayloadItem {
  name?: string;
  value?: number;
  payload?: Record<string, unknown>;
  color?: string;
}

function EditorialTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-xl border border-hairline bg-card px-3.5 py-2.5 text-xs shadow-lg">
      {label && <div className="font-semibold text-ink mb-1">{label}</div>}
      <div className="space-y-1">
        {payload.map((entry, i) => (
          <div key={i} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-ink-muted">
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color || '#D94E28' }}
              />
              {entry.name}
            </span>
            <span className="font-mono-num font-semibold text-ink">
              {entry.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TopChaptersChart({ data }: { data: ChapterAggregate[] }) {
  const router = useRouter();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const gridColor = isDark ? '#2B303B' : '#EAE3D7';
  const tickColor = isDark ? '#9AA2AF' : '#5C6470';

  const chartData = data.map((d) => ({
    ...d,
    shortChapter:
      d.chapter.length > 24 ? `${d.chapter.slice(0, 22)}…` : d.chapter,
  }));

  function goToPractice(subject: Subject, chapter: string) {
    router.push(
      `/practice?subject=${encodeURIComponent(subject)}&chapter=${encodeURIComponent(chapter)}&count=10`
    );
  }

  return (
    <div className="min-w-0 space-y-4">
      <div className="h-[340px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            layout="vertical"
            margin={{ top: 4, right: 14, left: 0, bottom: 4 }}
          >
            <CartesianGrid
              stroke={gridColor}
              strokeDasharray="3 3"
              horizontal={false}
            />
            <XAxis
              type="number"
              allowDecimals={false}
              tick={{ fill: tickColor, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey="shortChapter"
              width={132}
              tick={{ fill: tickColor, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{
                fill: isDark
                  ? 'rgba(255,255,255,0.04)'
                  : 'rgba(0,0,0,0.03)',
              }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const row = payload[0].payload as ChapterAggregate;
                return (
                  <div className="rounded-xl border border-hairline bg-card px-3.5 py-2.5 text-xs shadow-lg">
                    <div className="font-semibold text-ink">{row.chapter}</div>
                    <div className="mt-0.5 text-[11px] text-ink-muted">
                      {row.subject} · {row.sharePct}% of filtered pool
                    </div>
                    <div className="mt-2 flex items-center gap-4 font-mono-num">
                      <span className="text-ink">
                        <strong>{row.totalQuestions}</strong> Qs
                      </span>
                      <span className="text-ink-muted">
                        <strong>{row.totalMarks}</strong> marks
                      </span>
                    </div>
                  </div>
                );
              }}
            />
            <Bar
              dataKey="totalQuestions"
              name="Questions"
              radius={[0, 6, 6, 0]}
              barSize={18}
              animationDuration={700}
              className="cursor-pointer"
              onClick={(entry) => {
                const payload = entry?.payload as ChapterAggregate | undefined;
                if (payload) {
                  goToPractice(payload.subject, payload.chapter);
                }
              }}
            >
              {chartData.map((entry) => {
                const meta = SUBJECT_META[entry.subject];
                return (
                  <Cell
                    key={`${entry.subject}-${entry.chapter}`}
                    fill={isDark ? meta.darkColor : meta.color}
                  />
                );
              })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Direct Practise 10 Qs actions for each chapter bar */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 border-t border-hairline pt-4">
        {data.map((row, idx) => (
          <div
            key={`${row.subject}-${row.chapter}`}
            className="flex items-center justify-between gap-2 rounded-xl border border-hairline bg-paper px-3 py-2"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-mono-num text-[11px] text-ink-muted">
                  #{idx + 1}
                </span>
                <span
                  className="truncate text-xs font-semibold text-ink"
                  title={row.chapter}
                >
                  {row.chapter}
                </span>
              </div>
              <div className="mt-0.5 text-[11px] font-mono-num text-ink-muted">
                {row.totalQuestions} Qs · {row.totalMarks} marks
              </div>
            </div>
            <Link
              href={`/practice?subject=${encodeURIComponent(
                row.subject
              )}&chapter=${encodeURIComponent(row.chapter)}&count=10`}
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-hairline bg-card px-2.5 py-1.5 text-[11px] font-semibold text-ink hover:border-accent hover:text-accent transition-colors"
            >
              <span>Practise 10 Qs</span>
              <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}

export function YearComparisonChart({
  data,
  years,
}: {
  data: Array<
    { chapter: string; subject: Subject } & Record<string, number | string>
  >;
  years: number[];
}) {
  const router = useRouter();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const gridColor = isDark ? '#2B303B' : '#EAE3D7';
  const tickColor = isDark ? '#9AA2AF' : '#5C6470';

  // Two shades of Violet/Purple — distinct from Physics Blue, Chemistry Teal, and Maths Amber
  const yearColors = isDark
    ? ['#C4B5FD', '#7C3AED', '#A855F7']
    : ['#A78BFA', '#6D28D9', '#7E22CE'];

  const formatted = data.map((d) => ({
    ...d,
    shortLabel:
      d.chapter.length > 22 ? `${d.chapter.slice(0, 20)}…` : d.chapter,
  }));

  return (
    <div className="space-y-4">
      {/* Clear year legend */}
      <div className="flex flex-wrap items-center gap-4 text-xs">
        {years.map((y, idx) => (
          <div key={y} className="inline-flex items-center gap-2 font-medium">
            <span
              className="h-3 w-3 rounded-[4px]"
              style={{ backgroundColor: yearColors[idx % yearColors.length] }}
            />
            <span className="font-mono-num text-ink">{y}</span>
          </div>
        ))}
      </div>

      {/* Horizontal grouped bar chart for full readable chapter names */}
      <div className="h-[340px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={formatted}
            layout="vertical"
            margin={{ top: 4, right: 12, left: 0, bottom: 4 }}
          >
            <CartesianGrid
              stroke={gridColor}
              strokeDasharray="3 3"
              horizontal={false}
            />
            <XAxis
              type="number"
              allowDecimals={false}
              tick={{ fill: tickColor, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey="shortLabel"
              width={126}
              tick={{ fill: tickColor, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{
                fill: isDark
                  ? 'rgba(255,255,255,0.04)'
                  : 'rgba(0,0,0,0.03)',
              }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const row = payload[0].payload as {
                  chapter: string;
                  subject: Subject;
                };
                return (
                  <div className="rounded-xl border border-hairline bg-card px-3.5 py-2.5 text-xs shadow-lg">
                    <div className="font-semibold text-ink">{row.chapter}</div>
                    <div className="text-[11px] text-ink-muted mb-1.5">
                      {row.subject}
                    </div>
                    {payload.map((p, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between gap-4"
                      >
                        <span className="flex items-center gap-1.5 text-ink-muted">
                          <span
                            className="h-2.5 w-2.5 rounded-sm"
                            style={{ backgroundColor: p.color }}
                          />
                          {p.name}
                        </span>
                        <span className="font-mono-num font-semibold text-ink">
                          {p.value} Qs
                        </span>
                      </div>
                    ))}
                  </div>
                );
              }}
            />
            {years.map((y, idx) => (
              <Bar
                key={y}
                dataKey={`y${y}`}
                name={`${y}`}
                fill={yearColors[idx % yearColors.length]}
                radius={[0, 5, 5, 0]}
                barSize={10}
                animationDuration={650}
                className="cursor-pointer"
                onClick={(entry) => {
                  const payload = entry?.payload as
                    | { chapter: string; subject: Subject }
                    | undefined;
                  if (payload) {
                    router.push(
                      `/practice?subject=${encodeURIComponent(
                        payload.subject
                      )}&chapter=${encodeURIComponent(payload.chapter)}&count=10`
                    );
                  }
                }}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Clickable Practise 10 Qs actions */}
      <div className="flex flex-wrap gap-1.5 border-t border-hairline pt-3">
        {data.map((row) => (
          <Link
            key={`${row.subject}-${row.chapter}`}
            href={`/practice?subject=${encodeURIComponent(
              row.subject
            )}&chapter=${encodeURIComponent(row.chapter)}&count=10`}
            title={`Practise 10 Qs in ${row.chapter}`}
            className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-paper px-2.5 py-1 text-[11px] font-medium text-ink hover:border-accent hover:text-accent transition-colors"
          >
            <span className="max-w-[120px] truncate">{row.chapter}</span>
            <span className="text-ink-muted">·</span>
            <span className="font-semibold whitespace-nowrap">Practise 10 Qs</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function DifficultyMixChart({ data }: { data: DifficultyMixPoint[] }) {
  const total = data.reduce((s, d) => s + d.count, 0);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-4">
      <div className="relative h-52 sm:col-span-6">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="count"
              nameKey="difficulty"
              innerRadius={56}
              outerRadius={82}
              paddingAngle={3}
              stroke="none"
              animationDuration={700}
            >
              {data.map((d) => (
                <Cell
                  key={d.difficulty}
                  fill={DIFFICULTY_META[d.difficulty].color}
                />
              ))}
            </Pie>
            <Tooltip content={<EditorialTooltip />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-2xl font-bold tabular-nums text-ink">
            {total}
          </span>
          <span className="text-[11px] text-ink-muted">questions</span>
        </div>
      </div>

      <div className="space-y-3 sm:col-span-6">
        {data.map((item) => (
          <div key={item.difficulty} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 font-medium text-ink">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{
                    backgroundColor: DIFFICULTY_META[item.difficulty].color,
                  }}
                />
                {item.difficulty}
              </span>
              <span className="font-mono-num text-ink-muted">
                <strong className="text-ink">{item.count}</strong> ({item.pct}%)
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted-surface">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${item.pct}%`,
                  backgroundColor: DIFFICULTY_META[item.difficulty].color,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MarksDistributionChart({
  data,
}: {
  data: MarksDistributionPoint[];
}) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const gridColor = isDark ? '#2B303B' : '#EAE3D7';
  const tickColor = isDark ? '#9AA2AF' : '#5C6470';

  return (
    <div className="space-y-4">
      <div className="h-44 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 8, right: 12, left: -14, bottom: 4 }}
          >
            <CartesianGrid
              stroke={gridColor}
              strokeDasharray="3 3"
              vertical={false}
            />
            <XAxis
              dataKey="subject"
              tick={{ fill: tickColor, fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: tickColor, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{
                fill: isDark
                  ? 'rgba(255,255,255,0.04)'
                  : 'rgba(0,0,0,0.03)',
              }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const row = payload[0].payload as MarksDistributionPoint;
                return (
                  <div className="rounded-xl border border-hairline bg-card px-3.5 py-2.5 text-xs shadow-lg">
                    <div className="font-semibold text-ink">{row.subject}</div>
                    <div className="mt-1 space-y-0.5 font-mono-num text-ink-muted">
                      <div>
                        {row.questions} Qs × {row.marksPerQ} mark
                        {row.marksPerQ > 1 ? 's' : ''}
                      </div>
                      <div className="text-ink font-semibold">
                        {row.totalMarks} marks ({row.shareOfPaperPct}% of marks)
                      </div>
                    </div>
                  </div>
                );
              }}
            />
            <Bar
              dataKey="totalMarks"
              name="Total marks"
              radius={[6, 6, 0, 0]}
              barSize={38}
              animationDuration={650}
            >
              {data.map((entry) => {
                const meta = SUBJECT_META[entry.subject];
                return (
                  <Cell
                    key={entry.subject}
                    fill={isDark ? meta.darkColor : meta.color}
                  />
                );
              })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-1 min-[360px]:grid-cols-3 gap-2">
        {data.map((row) => {
          const meta = SUBJECT_META[row.subject];
          return (
            <div
              key={row.subject}
              className="min-w-0 rounded-xl border border-hairline bg-paper p-2.5"
            >
              <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{
                    backgroundColor: isDark ? meta.darkColor : meta.color,
                  }}
                />
                <span className="truncate">{meta.short}</span>
              </div>
              <div className="mt-1 font-display text-lg font-bold tabular-nums">
                {row.totalMarks}{' '}
                <span className="text-xs font-normal text-ink-muted">
                  marks
                </span>
              </div>
              <div className="text-[11px] text-ink-muted font-mono-num">
                {row.shareOfPaperPct}% share
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
