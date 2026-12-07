import type { StudentJdItem } from '@srm/shared';
import { FileText, Plus, TriangleAlert, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { POSITION_GROUP_LABELS, WORK_MODE_LABELS } from '@/features/jds/labels';
import { CompetitionSummary, LowCompetitionBadge } from './competition-badge';
import { FitBadge } from './fit';
import { JdDetailSheet } from './jd-detail-sheet';
import { ineligibleReasonText, scvText } from './labels';

/** Missing skills named on the card; the sheet lists them all. */
const GAPS_ON_CARD = 3;

interface JdCardProps {
  item: StudentJdItem;
  /** Position in the list being edited, from 1; null when not chosen. */
  rank: number | null;
  /** The list can be changed: the campaign is in preference selection, before the deadline. */
  editable: boolean;
  /** N_NV preferences are chosen already. */
  full: boolean;
  /** Asks to add the JD; the page warns first when the system does not suggest it (US-3.7 AC-4). */
  onAdd: () => void;
  onRemove: () => void;
}

/** What the card says about the fit, under the facts of the JD. */
function FitLine({ item }: { item: StudentJdItem }) {
  if (item.fit === 'INELIGIBLE') {
    return (
      <p className="flex gap-2 break-words">
        <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <span>
          <span className="text-muted-foreground">Chưa đáp ứng:</span>{' '}
          {item.ineligibleReasons.map(ineligibleReasonText).join('; ')}
        </span>
      </p>
    );
  }
  if (!item.match) {
    return (
      <p className="text-muted-foreground">
        {item.fit === 'PENDING'
          ? 'Đang chấm độ phù hợp với hồ sơ.'
          : item.preferenceRank !== null
            ? 'Đã lưu trong nguyện vọng; hệ thống sẽ chấm độ phù hợp ở lượt chấm kế tiếp.'
            : 'Chưa chấm chi tiết độ phù hợp; nếu bạn chọn, hệ thống sẽ chấm sau khi lưu.'}
      </p>
    );
  }
  const gaps = item.match.gaps.slice(0, GAPS_ON_CARD);
  const more = item.match.gaps.length - gaps.length;
  return (
    <p className="break-words">
      {gaps.length > 0 ? (
        <>
          <span className="text-muted-foreground">Kỹ năng còn thiếu:</span> {gaps.map((gap) => gap.skill).join(', ')}
          {more > 0 && ` và ${more} kỹ năng khác`}
        </>
      ) : (
        <span className="text-muted-foreground">Hồ sơ đáp ứng mọi kỹ năng JD yêu cầu.</span>
      )}
    </p>
  );
}

/**
 * One JD of the campaign (US-3.7 AC-1, US-3.3 AC-1, US-3.4 AC-4, AC-8): title, facts, where the
 * student stands (suggested, below the threshold, not eligible, not scored), S_cv when there is
 * one, the competition level, the detail sheet, and choose, whatever the fit.
 */
export function JdCard({ item, rank, editable, full, onAdd, onRemove }: JdCardProps) {
  const { jd } = item;
  const facts = [
    jd.positionGroup && POSITION_GROUP_LABELS[jd.positionGroup],
    jd.location,
    jd.workMode && WORK_MODE_LABELS[jd.workMode],
    `${jd.quota} chỉ tiêu`,
  ].filter((fact): fact is string => Boolean(fact));
  const scv = scvText(item);

  const choose = !editable ? null : rank !== null ? (
    <Button variant="outline" className="w-full sm:w-auto" onClick={onRemove}>
      <X data-icon="inline-start" />
      Bỏ chọn
    </Button>
  ) : (
    <Button className="w-full sm:w-auto" onClick={onAdd} disabled={full}>
      <Plus data-icon="inline-start" />
      Chọn
    </Button>
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="min-w-0">
          <h4 className="break-words">{jd.title}</h4>
        </CardTitle>
        <CardDescription className="truncate" title={jd.companyName}>
          {jd.companyName}
        </CardDescription>
        {scv && (
          <CardAction className="flex flex-col items-end">
            <span className="text-xl font-semibold tabular-nums">{scv}</span>
            <span className="text-xs text-muted-foreground">điểm phù hợp</span>
          </CardAction>
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-2 text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <FitBadge fit={item.fit} />
          {item.lowCompetitionSuggestion && <LowCompetitionBadge />}
          {jd.hasFile && (
            <Badge variant="outline">
              <FileText data-icon="inline-start" aria-hidden="true" />
              Có file JD gốc
            </Badge>
          )}
        </div>
        <p className="break-words text-muted-foreground">{facts.join(' · ')}</p>
        <FitLine item={item} />
        <CompetitionSummary competition={item.competition} />
      </CardContent>
      <CardFooter className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center sm:justify-end">
        {rank !== null && <Badge className="self-start sm:mr-auto sm:self-center">NV{rank}</Badge>}
        <JdDetailSheet item={item} footer={choose} />
        {choose}
      </CardFooter>
    </Card>
  );
}
