'use client';

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTheme } from '@/components/ThemeProvider';

export interface DailyProgressPoint {
  date: string;
  label: string;
  attempted: number;
  correct: number;
  accuracyPct: number;
}

export function ProgressLineChart({ data }: { data: DailyProgressPoint[] }) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const gridColor = isDark ? '#2B303B' : '#EAE3D7';
  const tickColor = isDark ? '#9AA2AF' : '#5C6470';
  const strokeColor = isDark ? '#EE6C4D' : '#D94E28';

  if (data.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-hairline bg-paper text-xs text-ink-muted">
        Solve questions across 1 or more days to plot your accuracy curve.
      </div>
    );
  }

  return (
    <div className="h-60 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data}
          margin={{ top: 12, right: 16, left: -14, bottom: 4 }}
        >
          <CartesianGrid
            stroke={gridColor}
            strokeDasharray="3 3"
            vertical={false}
          />
          <XAxis
            dataKey="label"
            tick={{ fill: tickColor, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            domain={[0, 100]}
            tick={{ fill: tickColor, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            unit="%"
          />
          <Tooltip
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const p = payload[0].payload as DailyProgressPoint;
              return (
                <div className="rounded-xl border border-hairline bg-card px-3.5 py-2.5 text-xs shadow-lg">
                  <div className="font-semibold text-ink">{p.date}</div>
                  <div className="mt-1 space-y-0.5 font-mono-num">
                    <div className="text-accent font-bold">
                      {p.accuracyPct}% accuracy
                    </div>
                    <div className="text-ink-muted">
                      {p.correct}/{p.attempted} solved
                    </div>
                  </div>
                </div>
              );
            }}
          />
          <Line
            type="monotone"
            dataKey="accuracyPct"
            stroke={strokeColor}
            strokeWidth={2.5}
            dot={{ r: 4, fill: strokeColor, strokeWidth: 0 }}
            activeDot={{ r: 6, fill: strokeColor }}
            animationDuration={700}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ActivityCalendar({
  countsByDate,
}: {
  countsByDate: Record<string, number>;
}) {
  // Build last 70 days (10 weeks) ending today
  const days: Array<{ date: string; count: number; label: string }> = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let i = 69; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    days.push({
      date: iso,
      count: countsByDate[iso] ?? 0,
      label: d.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
      }),
    });
  }

  // Group into 10 columns of 7 days
  const weeks: typeof days[] = [];
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7));
  }

  const getCellColor = (count: number) => {
    if (count === 0) return 'bg-muted-surface border-hairline';
    if (count <= 4) return 'bg-accent/25 border-accent/30';
    if (count <= 12) return 'bg-accent/55 border-accent/50';
    return 'bg-accent border-accent';
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {weeks.map((week, wIdx) => (
          <div key={wIdx} className="grid grid-rows-7 gap-1.5">
            {week.map((day) => (
              <div
                key={day.date}
                title={`${day.label}: ${day.count} question${day.count === 1 ? '' : 's'}`}
                className={`h-4 w-4 sm:h-4.5 sm:w-4.5 rounded-[4px] border transition-colors ${getCellColor(
                  day.count
                )}`}
              />
            ))}
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between text-[11px] text-ink-muted">
        <span>Last 10 weeks</span>
        <div className="flex items-center gap-1.5">
          <span>Less</span>
          <span className="h-3 w-3 rounded-[3px] border border-hairline bg-muted-surface" />
          <span className="h-3 w-3 rounded-[3px] bg-accent/25" />
          <span className="h-3 w-3 rounded-[3px] bg-accent/55" />
          <span className="h-3 w-3 rounded-[3px] bg-accent" />
          <span>More</span>
        </div>
      </div>
    </div>
  );
}
