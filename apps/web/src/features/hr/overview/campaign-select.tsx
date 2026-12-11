import type { HrCampaign } from '@srm/shared';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CAMPAIGN_STATUS_LABELS } from '@/features/center/campaigns/labels';

/** The campaign picker in the page header (DESIGN.md §6 › select, as on the center dashboard). */
export function HrCampaignSelect({
  campaigns,
  value,
  onChange,
}: {
  campaigns: readonly HrCampaign[];
  value: HrCampaign | null;
  onChange: (id: number) => void;
}) {
  if (campaigns.length === 0) return null;
  return (
    <Select value={value ? String(value.id) : undefined} onValueChange={(id) => onChange(Number(id))}>
      <SelectTrigger className="w-full sm:w-72" aria-label="Đợt thực tập">
        <SelectValue placeholder="Chọn đợt" />
      </SelectTrigger>
      <SelectContent position="popper">
        {campaigns.map((item) => (
          <SelectItem key={item.id} value={String(item.id)} textValue={item.name}>
            <span className="flex flex-col">
              <span className="break-words">{item.name}</span>
              <span className="text-xs text-muted-foreground">
                {CAMPAIGN_STATUS_LABELS[item.status]}
                {item.hasPublishedRound ? '' : ' · chưa công bố phân bổ'}
              </span>
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
