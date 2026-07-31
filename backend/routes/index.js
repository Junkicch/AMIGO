import { Router } from 'express';
import authRoutes from './authRoutes.js';

const router = Router();

router.use('/auth', authRoutes);

router.get('/status', (req, res) => {
  res.json({ message: 'API AMIGO funcionando!' });
});

export default router;
