import { Router } from 'express';
import { getAuditLogs } from '../controllers/auditController.js';
import { adminMiddleware } from '../middleware/auth.js';

const router = Router();

router.get('/audit-logs', adminMiddleware, getAuditLogs);

export default router;
