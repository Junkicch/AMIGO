import { Router } from 'express';
import { 
  indicados, 
  list_indicados, 
  list_all_indicados,
  list_recomendacoes, 
  list_vencedores, 
  login, 
  recomendacoes, 
  register, 
  requestPasswordReset,
  resetPassword,
  update_indicado,
  verifyResetToken,
  user_list_indicados, 
  vencedores 
} from '../controllers/authController.js';
import { authMiddleware, adminMiddleware } from '../middleware/auth.js';
import rateLimiter from '../middleware/rateLimiter.js';

const router = Router();

// Rotas públicas
router.post('/login', rateLimiter, login);
router.post('/request-password-reset', requestPasswordReset);
router.post('/reset-password', resetPassword);
router.get('/verify-reset-token/:token', verifyResetToken);
router.get('/list_recomendacoes', list_recomendacoes);
router.get('/list_vencedores', list_vencedores);

// Rotas autenticadas
router.post('/indicados', authMiddleware, indicados);
router.get('/user_list_indicados', authMiddleware, user_list_indicados);

// Rotas admin
router.post('/admin/register', adminMiddleware, register);
router.post('/admin/recomendacoes', adminMiddleware, recomendacoes);
router.post('/admin/vencedores', adminMiddleware, vencedores);
router.get('/admin/list_indicados', adminMiddleware, list_indicados);
router.get('/admin/all_indicados', adminMiddleware, list_all_indicados);
router.put('/admin/indicados/:id', adminMiddleware, update_indicado);

export default router;
