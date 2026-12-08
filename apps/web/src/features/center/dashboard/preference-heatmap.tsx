import { COMPETITION_LEVEL_LABELS, type CompetitionLevel, type HeatmapCell, type PreferenceHeatmap } from '@srm/shared';
import { cva } from 'class-variance-authority';
import { TriangleAlert } from 'lucide-react';
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { CompetitionBadge } from '@/features/student/preferences/competition-badge';
import { formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import { IconBadge } from '@/shared/ui/icon-badge';
import { formatRate } from './format';

// Preference / quota heatmap (US-6.1 AC-4, AC-5, AC-10): a table whose cells are tinted with the
// primary token by the competition level the API gives each count (US-3.4's thresholds), and
// always carry the numbers, so nothing rests on colour (DESIGN.md §2, §11). Text stays
// `foreground`: ≥ 8.9:1 on the darkest tint.

const heatCell = cva('text-center tabular-nums', {
  variants: {
    tone: {
      NONE: '',
      LOW: 'bg-primary/10',
      MEDIUM: 'bg-primary/25',
      HIGH: 'bg-primary/45',
    },
  },
  defaultVariants: { tone: 'NONE' },
});

const toneOf = (cell: Pick<HeatmapCell, 'count' | 'level'>) => (cell.count === 0 || cell.level === null ? 'NONE' : cell.level);

const LEGEND: readonly CompetitionLevel[] = ['LOW', 'MEDIUM', 'HIGH'];

function Counts({ count, rate }: { count: number; rate: HeatmapCell['ratio'] }) {
  return (
    <span className="flex flex-col items-center">
      <span className="font-medium">{formatNumber(count)}</span>
      <span className="text-xs">{formatRate(rate)}</span>
    </span>
  );
}

export function HeatmapLegend() {
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground" aria-label="Chú thích màu">
      {LEGEND.map((level) => (
        <li key={level} className="flex items-center gap-2">
          <span className={cn(heatCell({ tone: level }), 'size-4 rounded-sm border border-border')} aria-hidden="true" />
          {COMPETITION_LEVEL_LABELS[level]}
        </li>
      ))}
    </ul>
  );
}

export function PreferenceHeatmapTable({ heatmap }: { heatmap: PreferenceHeatmap }) {
  return (
    <Table>
      <TableCaption className="text-left">
        Mỗi ô: số nguyện vọng ở thứ tự đó và tỷ lệ so với chỉ tiêu của JD. Màu đậm dần theo mức cạnh tranh
        Thấp, Trung bình, Cao của đợt; ô 0 không tô.
      </TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>JD</TableHead>
          {heatmap.ranks.map((rank) => (
            <TableHead key={rank} className="text-center">
              NV{rank}
            </TableHead>
          ))}
          <TableHead className="text-center">Tổng</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {heatmap.rows.map((row) => (
          <TableRow key={row.jdId}>
            <TableHead scope="row" className="h-auto py-2 font-normal">
              <span className="flex min-w-0 max-w-72 flex-col gap-1">
                <span className="truncate font-medium">{row.title}</span>
                <span className="truncate text-muted-foreground">
                  {row.companyName} · Chỉ tiêu {formatNumber(row.quota)}
                </span>
                {row.underSubscribed && (
                  <span>
                    <IconBadge style={{ variant: 'outline', icon: TriangleAlert }}>Thiếu nguyện vọng</IconBadge>
                  </span>
                )}
              </span>
            </TableHead>
            {row.cells.map((cell) => (
              <TableCell key={cell.rank} className={heatCell({ tone: toneOf(cell) })}>
                <Counts count={cell.count} rate={cell.ratio} />
              </TableCell>
            ))}
            <TableCell className={heatCell({ tone: toneOf(row.total) })}>
              <span className="flex flex-col items-center gap-1">
                <Counts count={row.total.count} rate={row.total.ratio} />
                {row.total.level && <CompetitionBadge level={row.total.level} />}
              </span>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
