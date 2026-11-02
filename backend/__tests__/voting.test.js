import { describe, it, expect, jest, beforeEach } from '@jest/globals';

jest.unstable_mockModule('../config/db.js', () => ({
  default: { query: jest.fn(), connect: jest.fn() },
}));

jest.unstable_mockModule('../services/emailService.js', () => ({
  default: { sendMail: jest.fn().mockResolvedValue(true) },
}));

jest.unstable_mockModule('xss', () => ({
  default: (str) => (typeof str === 'string' ? str.replace(/<[^>]*>/g, '') : str),
}));

const pool = (await import('../config/db.js')).default;
const authController = await import('../controllers/authController.js');

const mockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

const makeClient = () => ({
  query: jest.fn().mockResolvedValue({ rows: [] }),
  release: jest.fn(),
});

beforeEach(() => {
  jest.clearAllMocks();
});

describe('voting - set_indicado_voting', () => {
  it('abre a votação e retorna o indicado', async () => {
    pool.query.mockResolvedValue({ rows: [{ id: 1, name: 'filme a', category: 'filme', voting: true }] });
    const req = { params: { id: '1' }, body: { voting: true }, userId: 4, ip: '127.0.0.1', headers: {} };
    const res = mockRes();
    await authController.set_indicado_voting(req, res);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      message: 'Indicado aberto para votação',
      indicado: expect.objectContaining({ id: 1, voting: true }),
    }));
  });

  it('rejeita voting que não é boolean', async () => {
    const req = { params: { id: '1' }, body: { voting: 'sim' }, userId: 4 };
    const res = mockRes();
    await authController.set_indicado_voting(req, res);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(pool.query).not.toHaveBeenCalled();
  });

  it('retorna 404 se o indicado não existe', async () => {
    pool.query.mockResolvedValue({ rows: [] });
    const req = { params: { id: '99' }, body: { voting: true }, userId: 4, ip: '127.0.0.1', headers: {} };
    const res = mockRes();
    await authController.set_indicado_voting(req, res);
    expect(res.status).toHaveBeenCalledWith(404);
  });
});

describe('voting - voting_data', () => {
  it('retorna indicados abertos e os votos do usuário', async () => {
    pool.query
      .mockResolvedValueOnce({ rows: [{ id: 1, name: 'filme a', category: 'filme', points: 5, image: null }] })
      .mockResolvedValueOnce({ rows: [{ indicado_id: 1, place: 2 }] });
    const req = { userId: 7 };
    const res = mockRes();
    await authController.voting_data(req, res);
    expect(res.json).toHaveBeenCalledWith({
      indicados: [{ id: 1, name: 'filme a', category: 'filme', points: 5, image: null }],
      myVotes: [{ indicado_id: 1, place: 2 }],
    });
  });
});

describe('voting - submit_votes', () => {
  const openTwo = {
    rows: [
      { id: 1, name: 'filme a' },
      { id: 2, name: 'filme b' },
    ],
  };

  it('registra o boletim completo da categoria', async () => {
    const client = makeClient();
    pool.connect.mockResolvedValue(client);
    pool.query
      .mockResolvedValueOnce(openTwo) // SELECT dos indicados abertos
      .mockResolvedValueOnce({ rows: [] }); // audit log

    const req = {
      body: {
        category: 'filme',
        votes: [
          { indicado_id: 1, place: 1 },
          { indicado_id: 2, place: 2 },
        ],
      },
      userId: 7,
      ip: '127.0.0.1',
      headers: {},
    };
    const res = mockRes();
    await authController.submit_votes(req, res);

    expect(res.status).toHaveBeenCalledWith(201);
    expect(client.query).toHaveBeenCalledWith('BEGIN');
    expect(client.query).toHaveBeenCalledWith(
      'INSERT INTO votes (user_id, indicado_id, place) VALUES ($1, $2, $3)',
      [7, 1, 1]
    );
    expect(client.query).toHaveBeenCalledWith(
      'INSERT INTO votes (user_id, indicado_id, place) VALUES ($1, $2, $3)',
      [7, 2, 2]
    );
    expect(client.query).toHaveBeenCalledWith('COMMIT');
    expect(client.release).toHaveBeenCalled();
  });

  it('aceita indicados repetidos (mesmo nome) na mesma posição', async () => {
    const client = makeClient();
    pool.connect.mockResolvedValue(client);
    pool.query
      .mockResolvedValueOnce({
        rows: [
          { id: 1, name: 'filme a' },
          { id: 2, name: 'filme a' },
          { id: 3, name: 'filme b' },
        ],
      })
      .mockResolvedValueOnce({ rows: [] });

    const req = {
      body: {
        category: 'filme',
        votes: [
          { indicado_id: 1, place: 1 },
          { indicado_id: 2, place: 1 },
          { indicado_id: 3, place: 2 },
        ],
      },
      userId: 7,
      ip: '127.0.0.1',
      headers: {},
    };
    const res = mockRes();
    await authController.submit_votes(req, res);
    expect(res.status).toHaveBeenCalledWith(201);
  });

  it('rejeita repetidos do mesmo nome em posições diferentes', async () => {
    pool.query.mockResolvedValueOnce({
      rows: [
        { id: 1, name: 'filme a' },
        { id: 2, name: 'filme a' },
      ],
    });
    const req = {
      body: {
        category: 'filme',
        votes: [
          { indicado_id: 1, place: 1 },
          { indicado_id: 2, place: 2 },
        ],
      },
      userId: 7,
    };
    const res = mockRes();
    await authController.submit_votes(req, res);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: 'Indicados com o mesmo nome devem ficar na mesma posição' });
    expect(pool.connect).not.toHaveBeenCalled();
  });

  it('rejeita posições repetidas entre nomes diferentes', async () => {
    pool.query.mockResolvedValueOnce(openTwo);
    const req = {
      body: {
        category: 'filme',
        votes: [
          { indicado_id: 1, place: 1 },
          { indicado_id: 2, place: 1 },
        ],
      },
      userId: 7,
    };
    const res = mockRes();
    await authController.submit_votes(req, res);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: 'As posições precisam ser únicas, de 1 até 2' });
  });

  it('rejeita indicado que não está aberto na categoria', async () => {
    pool.query.mockResolvedValueOnce(openTwo);
    const req = {
      body: {
        category: 'filme',
        votes: [
          { indicado_id: 1, place: 1 },
          { indicado_id: 99, place: 2 },
        ],
      },
      userId: 7,
    };
    const res = mockRes();
    await authController.submit_votes(req, res);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: 'Indicado não pertence a esta categoria' });
  });

  it('rejeita categoria sem indicados abertos', async () => {
    pool.query.mockResolvedValueOnce({ rows: [] });
    const req = { body: { category: 'serie', votes: [{ indicado_id: 1, place: 1 }] }, userId: 7 };
    const res = mockRes();
    await authController.submit_votes(req, res);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: 'Categoria não está aberta para votação' });
  });

  it('rejeita vazio', async () => {
    const req = { body: { category: 'filme', votes: [] }, userId: 7 };
    const res = mockRes();
    await authController.submit_votes(req, res);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: 'Nenhum voto enviado' });
    expect(pool.query).not.toHaveBeenCalled();
  });
});
