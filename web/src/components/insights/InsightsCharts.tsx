'use client';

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
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const gridColor = isDark ? '#2B303B' : '#EAE3D7';
  const tickColor = isDark ? '#9AA2AF' : '#5C6470';

  const chartData = data.map((d) => ({
    ...d,
    shortChapter:
      d.chapter.length > 22 ? `${d.chapter.slice(0, 20)}…` : d.chapter,
  }));

  return (
    <div className="h-[340px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          layout="vertical"
          margin={{ top: 4, right: 20, left: 4, bottom: 4 }}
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
            width={145}
            tick={{ fill: tickColor, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)' }}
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
  );
}

export function YearComparisonChart({
  data,
  years,
}: {
  data: Array<{ chapter: string; subject: string } & Record<string, number | string>>;
  years: number[];
}) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const gridColor = isDark ? '#2B303B' : '#EAE3D7';
  const tickColor = isDark ? '#9AA2AF' : '#5C6470';

  const yearColors = isDark
    ? ['#5B9BFF', '#EE6C4D', '#2DD4BF']
    : ['#171A1F', '#D94E28', '#0F766E'];

  const formatted = data.map((d) => ({
    ...d,
    shortLabel:
      d.chapter.length > 14 ? `${d.chapter.slice(0, 12)}…` : d.chapter,
  }));

  return (
    <div className="h-[300px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={formatted}
          margin={{ top: 10, right: 12, left: -14, bottom: 28 }}
        >
          <CartesianGrid
            stroke={gridColor}
            strokeDasharray="3 3"
            vertical={false}
          />
          <XAxis
            dataKey="shortLabel"
            tick={{ fill: tickColor, fontSize: 11 }}
            angle={-25}
            textAnchor="end"
            interval={0}
            height={54}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fill: tickColor, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)' }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const row = payload[0].payload as { chapter: string; subject: string };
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
                          className="h-2 w-2 rounded-full"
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
              radius={[5, 5, 0, 0]}
              barSize={14}
              animationDuration={650}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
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
                  style={{ backgroundColor: DIFFICULTY_META[item.difficulty].color }}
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
              cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)' }}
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
              barSize={36}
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

      <div className="grid grid-cols-3 gap-2">
        {data.map((row) => {
          const meta = SUBJECT_META[row.subject];
          return (
            <div
              key={row.subject}
              className="rounded-xl border border-hairline bg-paper p-2.5"
            >
              <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: isDark ? meta.darkColor : meta.color }}
                />
                <span className="truncate">{meta.short}</span>
              </div>
              <div className="mt-1 font-display text-lg font-bold tabular-nums">
                {row.totalMarks}
                <span className="ml-1 text-[11px] font-normal text-ink-muted">
                  m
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
