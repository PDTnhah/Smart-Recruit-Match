import {
  CampaignDashboardSchema,
  CampaignReportIdSchema,
  CampaignReportListSchema,
  CampaignReportSchema,
  ExportCampaignReportRequestSchema,
  FileUrlSchema,
} from '@srm/shared';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// DTO classes over the shared Zod schemas (AD-6).

export class CampaignDashboardDto extends createZodDto(CampaignDashboardSchema) {}

// Close reports (US-6.5).

export class ExportCampaignReportRequestDto extends createZodDto(ExportCampaignReportRequestSchema) {}

export class CampaignReportDto extends createZodDto(CampaignReportSchema) {}

export class CampaignReportListDto extends createZodDto(CampaignReportListSchema) {}

export class CampaignReportUrlDto extends createZodDto(FileUrlSchema) {}

/** Route parameters `:id/reports/:reportId`. */
export class CampaignReportParamDto extends createZodDto(
  z.object({ id: z.coerce.number().int().positive(), reportId: CampaignReportIdSchema }),
) {}
