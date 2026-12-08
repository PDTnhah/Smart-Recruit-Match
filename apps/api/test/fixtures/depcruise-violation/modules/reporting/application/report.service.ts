import { AiGatewayService } from '../../aigateway';
import { cvs } from '../../../db/schema/cvs';

export class ReportService {
  constructor(private readonly ai: AiGatewayService) {}

  readonly table = cvs;
}
