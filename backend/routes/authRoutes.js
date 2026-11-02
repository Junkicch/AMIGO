import { Router } from 'express';
import {
  deleteUsers,
  delete_indicado,
  indicados,
  list_all_indicados,
  list_recomendacoes,
  list_users,
  list_vencedores,
  login,
  me,
  recomendacoes,
  register,
  requestPasswordReset,
  resetPassword,
  set_indicado_voting,
  submit_votes,
  update,
  update_indicado,
  verifyResetToken,
  user_list_indicados,
  vencedores,
  voting_data
} from '../controllers/authController.js';
import { authMiddleware, adminMiddleware } from '../middleware/auth.js';
import rateLimiter from '../middleware/rateLimiter.js';
import upload from '../middleware/upload.js';

const router = Router();

// Rotas públicas
router.post('/login', rateLimiter, login);
router.post('/request-password-reset', rateLimiter, requestPasswordReset);
router.post('/reset-password', rateLimiter, resetPassword);
router.get('/verify-reset-token/:token', verifyResetToken);
router.get('/list_recomendacoes', list_recomendacoes);
router.get('/list_vencedores', list_vencedores);

// Rotas autenticadas
router.get('/me', authMiddleware, me);
router.post('/indicados', authMiddleware, indicados);
router.get('/user_list_indicados', authMiddleware, user_list_indicados);
router.put('/update', authMiddleware, update);
router.get('/voting', authMiddleware, voting_data);
router.post('/voting', authMiddleware, submit_votes);

// Rotas admin
router.post('/admin/register', adminMiddleware, rateLimiter, register);
router.post('/admin/recomendacoes', adminMiddleware, upload.single('image'), recomendacoes);
router.post('/admin/vencedores', adminMiddleware, vencedores);
router.get('/admin/all_indicados', adminMiddleware, list_all_indicados);
router.get('/admin/list_users', adminMiddleware, list_users);
router.put('/admin/indicados/:id', adminMiddleware, upload.single('image'), update_indicado);
router.put('/admin/indicados/:id/voting', adminMiddleware, set_indicado_voting);
router.delete('/admin/indicados/:id', adminMiddleware, delete_indicado);
router.delete('/admin/deleteUsers', adminMiddleware, deleteUsers);

export default router;
