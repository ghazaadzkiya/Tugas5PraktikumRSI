import type { Request, Response } from 'express';
import { getValidated } from '../middlewares/validate.ts';
import { parseAuditLogQuery } from '../schemas/auditSchema.ts';
import { AuditLogService } from '../services/auditLogService.ts';

export class AuditLogController {
  private auditLogService: AuditLogService;

  constructor(auditLogService: AuditLogService = new AuditLogService()) {
    this.auditLogService = auditLogService;
  }

  list = async (req: Request, res: Response): Promise<void> => {
    const query = parseAuditLogQuery(req.query);
    const data = await this.auditLogService.list(query);

    res.status(200).json({ status: 'success', data });
  };

  get = async (req: Request, res: Response): Promise<void> => {
    const params = getValidated<{ id: number }>(res, 'params');
    const data = await this.auditLogService.get(params.id);

    res.status(200).json({ status: 'success', data });
  };
}
