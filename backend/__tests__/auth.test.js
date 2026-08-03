import { describe, it, expect, jest, beforeEach } from '@jest/globals';

jest.unstable_mockModule('jsonwebtoken', () => ({
  default: { verify: jest.fn() },
}));

jest.unstable_mockModule('../config/db.js', () => ({
  default: { query: jest.fn() },
}));

const jwt = (await import('jsonwebtoken')).default;
const pool = (await import('../config/db.js')).default;
const { authMiddleware, adminMiddleware } = await import('../middleware/auth.js');

const mockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

beforeEach(() => {
  jest.clearAllMocks();
  process.env.JWT_SECRET = 'test-secret';
});

describe('../middleware/auth.js', () => {
  describe('authMiddleware', () => {
    it('deve retornar 401 se não houver token', async () => {
      const req = { headers: {} };
      const res = mockRes();
      const next = jest.fn();
      await authMiddleware(req, res, next);
      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({ error: 'Acesso negado' });
    });

    it('deve retornar 401 se token for inválido', async () => {
      jwt.verify.mockImplementation(() => { throw new Error('invalid'); });
      const req = { headers: { authorization: 'Bearer token-invalido' } };
      const res = mockRes();
      const next = jest.fn();
      await authMiddleware(req, res, next);
      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({ error: 'Token inválido' });
    });

    it('deve chamar next e setar userId se token for válido', async () => {
      jwt.verify.mockReturnValue({ id: 1 });
      const req = { headers: { authorization: 'Bearer token-valido' } };
      const res = mockRes();
      const next = jest.fn();
      await authMiddleware(req, res, next);
      expect(next).toHaveBeenCalled();
      expect(req.userId).toBe(1);
    });
  });

  describe('adminMiddleware', () => {
    it('deve retornar 401 se não houver token', async () => {
      const req = { headers: {} };
      const res = mockRes();
      const next = jest.fn();
      await adminMiddleware(req, res, next);
      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({ error: 'Acesso negado' });
    });

    it('deve retornar 403 se usuário não for admin', async () => {
      jwt.verify.mockReturnValue({ id: 1 });
      pool.query.mockResolvedValue({ rows: [{ admin: false }] });
      const req = { headers: { authorization: 'Bearer token-valido' } };
      const res = mockRes();
      const next = jest.fn();
      await adminMiddleware(req, res, next);
      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith({ error: 'Acesso restrito a administradores' });
    });

    it('deve chamar next e setar userId se for admin', async () => {
      jwt.verify.mockReturnValue({ id: 1 });
      pool.query.mockResolvedValue({ rows: [{ admin: true }] });
      const req = { headers: { authorization: 'Bearer token-valido' } };
      const res = mockRes();
      const next = jest.fn();
      await adminMiddleware(req, res, next);
      expect(next).toHaveBeenCalled();
      expect(req.userId).toBe(1);
    });
  });
});
