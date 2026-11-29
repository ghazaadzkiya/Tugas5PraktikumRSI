import { Router } from 'express';
import { AuditLogController } from '../controllers/auditLogController.ts';
import { authenticate } from '../middlewares/auth.ts';
import { authorize } from '../middlewares/authorize.ts';
import { validate } from '../middlewares/validate.ts';
import { idParamSchema } from '../schemas/auditSchema.ts';

const auditLogRouter = Router();
const auditLogController = new AuditLogController();

auditLogRouter.get(
  '/',
  authenticate,
  authorize('admin'),
  auditLogController.list,
);

auditLogRouter.get(
  '/:id',
  authenticate,
  authorize('admin'),
  validate(idParamSchema, 'params'),
  auditLogController.get,
);

export { auditLogRouter };
