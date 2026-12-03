import { type Campaign, fileId, type ReusableCv } from '@srm/shared';
import { CircleAlert, Copy } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from '@/components/ui/field';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Spinner } from '@/components/ui/spinner';
import { formatDateTime } from '@/lib/format';
import { ApiRequestError, apiErrorMessage } from '@/shared/api/errors';
import { ViewFileButton } from '@/shared/files/view-file-button';
import { useReusableCvs, useReuseCv } from './api';
import { ConfirmActionDialog } from './confirm-action-dialog';

/** The reuse-specific wording of a refusal; anything else uses the shared messages. */
function reuseErrorMessage(error: unknown): string {
  if (error instanceof ApiRequestError && error.body?.code === 'CAMPAIGN_PHASE_MISMATCH') {
    return 'Đã hết hạn nộp CV của đợt này nên không dùng lại CV được.';
  }
  return apiErrorMessage(error);
}

function ReusableOption({ cv }: { cv: ReusableCv }) {
  const id = `cv-reuse-${cv.cvId}`;
  return (
    <FieldLabel htmlFor={id}>
      <Field orientation="horizontal" className="pointer-coarse:min-h-11">
        <FieldContent className="min-w-0">
          <FieldTitle className="break-words">{cv.campaignName}</FieldTitle>
          <FieldDescription className="break-words">
            Phiên bản {cv.version} · {cv.fileName} · nộp lúc {formatDateTime(cv.createdAt)}
          </FieldDescription>
        </FieldContent>
        <RadioGroupItem value={String(cv.cvId)} id={id} />
      </Field>
    </FieldLabel>
  );
}

/**
 * US-1.11 AC-7 (CONTEXT D72): reuse a CV the student confirmed in another campaign. The copy keeps
 * the analysed profile, so no AI runs; the student reviews and confirms it in this campaign. Shows
 * nothing while loading, on error, or with nothing to reuse: uploading stays the way in. Replacing
 * the CV of this campaign asks first.
 */
export function CvReuseCard({ campaign, hasCv }: { campaign: Campaign; hasCv: boolean }) {
  const reusable = useReusableCvs(campaign.id);
  const reuse = useReuseCv();
  const [chosenId, setChosenId] = useState<number | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pending = reuse.isPending;

  const items = reusable.data ?? [];
  if (items.length === 0) return null;
  // The newest one until the student picks another.
  const chosen = items.find((cv) => cv.cvId === chosenId) ?? items[0]!;

  async function send() {
    setError(null);
    try {
      await reuse.mutateAsync({ campaignId: campaign.id, sourceCvId: chosen.cvId });
      setConfirming(false);
      toast.success('Đã dùng lại CV cho đợt này. Xem lại hồ sơ rồi bấm Xác nhận.');
    } catch (caught) {
      setError(reuseErrorMessage(caught));
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Dùng lại CV đã xác nhận</h2>
        </CardTitle>
        <CardDescription>
          Chọn CV đã xác nhận ở đợt khác. CV và hồ sơ năng lực được chép sang đợt này, không cần chờ phân tích lại.
          Sau đó xem lại hồ sơ và bấm Xác nhận để CV được dùng trong đợt này.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <FieldGroup>
          {error && !confirming && (
            <Alert variant="destructive">
              <CircleAlert />
              <AlertTitle>Chưa dùng lại được CV</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <FieldSet>
            <FieldLegend variant="label">CV muốn dùng lại</FieldLegend>
            <RadioGroup
              value={String(chosen.cvId)}
              onValueChange={(value) => {
                setChosenId(Number(value));
                setError(null);
              }}
              disabled={pending}
            >
              {items.map((cv) => (
                <ReusableOption key={cv.cvId} cv={cv} />
              ))}
            </RadioGroup>
          </FieldSet>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <ViewFileButton fileId={fileId('cv', chosen.cvId)} label={`Xem file: ${chosen.fileName}`} />
            </div>
            <Button
              onClick={() => (hasCv ? setConfirming(true) : void send())}
              disabled={pending}
              className="w-full sm:w-auto"
            >
              {pending && !confirming ? <Spinner data-icon="inline-start" /> : <Copy data-icon="inline-start" />}
              Dùng CV này
            </Button>
          </div>
        </FieldGroup>
      </CardContent>
      <ConfirmActionDialog
        open={confirming}
        onClose={() => {
          setConfirming(false);
          setError(null);
        }}
        title="Thay CV đang dùng ở đợt này?"
        description={`CV đang dùng ở đợt “${campaign.name}” sẽ được thay bằng CV đã chọn. Phiên bản cũ vẫn nằm trong lịch sử. Sau đó cần xem lại hồ sơ và xác nhận.`}
        actionLabel="Dùng CV này"
        onConfirm={() => void send()}
        pending={pending}
        error={error}
        errorTitle="Chưa dùng lại được CV"
      />
    </Card>
  );
}
