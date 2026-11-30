import type { FillRateRow, FillRates } from '@srm/shared';
import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  type SortingState,
  useReactTable,
} from '@tanstack/react-table';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { JD_STATUS_LABELS } from '@/features/jds/labels';
import { formatNumber } from '@/lib/format';
import { formatRate, rateValue } from './format';

function SortButton({ label, sorted, onClick }: { label: string; sorted: false | 'asc' | 'desc'; onClick: () => void }) {
  const Icon = sorted === 'asc' ? ArrowUp : sorted === 'desc' ? ArrowDown : ArrowUpDown;
  return (
    <Button variant="ghost" size="sm" className="-ml-2" onClick={onClick}>
      {label}
      <Icon data-icon="inline-end" aria-hidden="true" />
      <span className="sr-only">
        {sorted === 'asc' ? '(tăng dần)' : sorted === 'desc' ? '(giảm dần)' : '(theo tên công ty)'}
      </span>
    </Button>
  );
}

const sortable = (
  id: string,
  label: string,
  value: (row: FillRateRow) => number,
  cell: (row: FillRateRow) => string,
): ColumnDef<FillRateRow> => ({
  id,
  accessorFn: value,
  header: ({ column }) => (
    <SortButton label={label} sorted={column.getIsSorted()} onClick={() => column.toggleSorting(column.getIsSorted() !== 'desc')} />
  ),
  cell: ({ row }) => <span className="tabular-nums">{cell(row.original)}</span>,
  sortDescFirst: true,
});

const COLUMNS: ColumnDef<FillRateRow>[] = [
  {
    id: 'jd',
    accessorFn: (row) => `${row.companyName} ${row.title}`,
    header: ({ column }) => (
      <SortButton label="JD" sorted={column.getIsSorted()} onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')} />
    ),
    cell: ({ row }) => (
      <span className="flex min-w-0 max-w-72 flex-col">
        <span className="truncate font-medium">{row.original.title}</span>
        <span className="truncate text-muted-foreground">
          {row.original.companyName} · {JD_STATUS_LABELS[row.original.jdStatus]}
        </span>
      </span>
    ),
  },
  sortable('quota', 'Chỉ tiêu', (row) => row.quota, (row) => formatNumber(row.quota)),
  sortable('accepted', 'Đã nhận', (row) => row.accepted, (row) => formatNumber(row.accepted)),
  sortable('inProgress', 'Đang trong quy trình', (row) => row.inProgress, (row) => formatNumber(row.inProgress)),
  sortable('rate', 'Tỷ lệ lấp đầy', (row) => rateValue(row.rate), (row) => formatRate(row.rate)),
];

const ariaSort = (sorted: false | 'asc' | 'desc') =>
  sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : undefined;

/**
 * Fill rate of each approved JD (US-6.1 AC-3, AC-10): TanStack Table sorted by a column on click,
 * by company name then JD id until then (the server's order); the total row stays at the foot.
 */
export function FillRateTable({ fillRates }: { fillRates: FillRates }) {
  const [sorting, setSorting] = useState<SortingState>([]);
  // The compiler leaves this component unmemoized; `table` never leaves it, so nothing goes stale.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: fillRates.rows,
    columns: COLUMNS,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });
  const { total } = fillRates;
  return (
    <Table>
      <TableHeader>
        {table.getHeaderGroups().map((group) => (
          <TableRow key={group.id}>
            {group.headers.map((header) => (
              <TableHead key={header.id} aria-sort={ariaSort(header.column.getIsSorted())}>
                {flexRender(header.column.columnDef.header, header.getContext())}
              </TableHead>
            ))}
          </TableRow>
        ))}
      </TableHeader>
      <TableBody>
        {table.getRowModel().rows.map((row) => (
          <TableRow key={row.id}>
            {row.getVisibleCells().map((cell) => (
              <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableHead scope="row">Toàn đợt</TableHead>
          <TableCell className="tabular-nums">{formatNumber(total.quota)}</TableCell>
          <TableCell className="tabular-nums">{formatNumber(total.accepted)}</TableCell>
          <TableCell className="tabular-nums">{formatNumber(total.inProgress)}</TableCell>
          <TableCell className="tabular-nums">{formatRate(total.rate)}</TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  );
}
