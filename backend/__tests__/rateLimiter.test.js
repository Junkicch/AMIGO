import { describe, it, expect, jest, beforeEach } from '@jest/globals';

jest.unstable_mockModule('../config/db.js', () => ({
  default: { query: jest.fn() },
}));

const pool = (await import('../config/db.js')).default;
const rateLimiter = (await import('../middleware/rateLimiter.js')).default;

const mockRes = (statusCode = 200) => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.statusCode = statusCode;
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe('../middleware/rateLimiter.js', () => {
  it('deve chamar next se não houver name', async () => {
    const req = { body: {} };
    const res = mockRes();
    const next = jest.fn();
    await rateLimiter(req, res, next);
    expect(next).toHaveBeenCalled();
  });

  it('deve retornar 403 se conta estiver bloqueada', async () => {
    pool.query.mockResolvedValue({ rows: [{ locked: true, failed_attempts: 3 }] });
    const req = { body: { name: 'Teste' } };
    const res = mockRes();
    const next = jest.fn();
    await rateLimiter(req, res, next);
    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({
      error: 'Conta bloqueada. Altere sua senha para desbloquear.',
      locked: true
    });
  });

  it('deve incrementar failed_attempts em login com erro', async () => {
    pool.query
      .mockResolvedValueOnce({ rows: [{ locked: false, failed_attempts: 1 }] })
      .mockResolvedValueOnce({ rows: [{ id: 1, locked: false, failed_attempts: 1 }] })
      .mockResolvedValueOnce({});
    const req = { body: { name: 'Teste' } };
    const res = mockRes(401);
    const next = jest.fn();
    await rateLimiter(req, res, next);
    expect(next).toHaveBeenCalled();
    await res.json({ error: 'Credenciais inválidas' });
    expect(pool.query).toHaveBeenCalledWith(
      expect.stringContaining('UPDATE users SET failed_attempts'),
      [2, 1]
    );
  });

  it('deve bloquear conta após 3 tentativas', async () => {
    pool.query
      .mockResolvedValueOnce({ rows: [{ locked: false, failed_attempts: 2 }] })
      .mockResolvedValueOnce({ rows: [{ id: 1, locked: false, failed_attempts: 2 }] })
      .mockResolvedValueOnce({});
    const req = { body: { name: 'Teste' } };
    const res = mockRes(401);
    const next = jest.fn();
    await rateLimiter(req, res, next);
    await res.json({ error: 'Credenciais inválidas' });
    expect(pool.query).toHaveBeenCalledWith(
      expect.stringContaining('locked = true'),
      [3, 1]
    );
  });

  it('deve resetar failed_attempts no login com sucesso', async () => {
    pool.query
      .mockResolvedValueOnce({ rows: [{ locked: false, failed_attempts: 2 }] })
      .mockResolvedValueOnce({});
    const req = { body: { name: 'Teste' } };
    const res = mockRes(200);
    const next = jest.fn();
    await rateLimiter(req, res, next);
    await res.json({ token: 'abc123' });
    expect(pool.query).toHaveBeenCalledWith(
      expect.stringContaining('SET failed_attempts = 0'),
      ['teste']
    );
  });
});
