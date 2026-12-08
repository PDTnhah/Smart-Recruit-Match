import { FUNNEL_STAGE_LABELS, type FunnelStep } from '@srm/shared';
import { Bar, BarChart, LabelList, XAxis, YAxis } from 'recharts';
import { type ChartConfig, ChartContainer } from '@/components/ui/chart';
import { formatNumber } from '@/lib/format';

/** The primary token: 6.8:1 on white (DESIGN.md §11). */
const CONFIG = { students: { label: 'Sinh viên', color: 'var(--primary)' } } satisfies ChartConfig;

/** A stage name, left-aligned at the chart's edge so the names line up as a column. */
function StageTick({ y, payload }: { y?: number; payload?: { value?: string } }) {
  return (
    <text x={0} y={y} dy={4} textAnchor="start">
      {payload?.value}
    </text>
  );
}

/**
 * The funnel as horizontal bars, one per stage (US-6.1 AC-10). Hidden from screen readers: the
 * list beside it says the same in words (DESIGN.md §6 `chart`, §11). Loaded lazily, so Recharts
 * stays out of the main bundle.
 */
export function FunnelChart({ funnel }: { funnel: readonly FunnelStep[] }) {
  const data = funnel.map((step) => ({ stage: FUNNEL_STAGE_LABELS[step.stage], students: step.students }));
  return (
    <ChartContainer config={CONFIG} className="aspect-auto h-80 w-full" aria-hidden="true">
      <BarChart data={data} layout="vertical" margin={{ left: 0, right: 48 }}>
        <XAxis type="number" dataKey="students" hide allowDecimals={false} />
        <YAxis type="category" dataKey="stage" width={160} tickLine={false} axisLine={false} tick={<StageTick />} />
        <Bar dataKey="students" fill="var(--color-students)" radius={4} isAnimationActive={false}>
          <LabelList
            dataKey="students"
            position="right"
            className="fill-foreground tabular-nums"
            formatter={(value: unknown) => (typeof value === 'number' ? formatNumber(value) : '')}
          />
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}
