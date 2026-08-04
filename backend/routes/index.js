import { Router } from 'express';
import authRoutes from './authRoutes.js';
import auditRoutes from './auditRoutes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/admin', auditRoutes);

router.get('/status', (req, res) => {
  res.json({ message: 'API AMIGO funcionando!' });
});

export default router;
