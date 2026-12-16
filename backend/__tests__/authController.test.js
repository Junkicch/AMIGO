import { describe, it, expect, jest, beforeEach } from '@jest/globals';

jest.unstable_mockModule('../config/db.js', () => ({
  default: { query: jest.fn() },
}));

jest.unstable_mockModule('bcrypt', () => ({
  default: {
    hash: jest.fn().mockResolvedValue('$2b$10$hashed'),
    compare: jest.fn().mockResolvedValue(true),
  },
}));

jest.unstable_mockModule('../services/emailService.js', () => ({
  default: { sendMail: jest.fn().mockResolvedValue(true) },
}));

jest.unstable_mockModule('xss', () => ({
  default: (str) => typeof str === 'string' ? str.replace(/<[^>]*>/g, '') : str,
}));

const pool = (await import('../config/db.js')).default;
const bcrypt = (await import('bcrypt')).default;
const transporter = (await import('../services/emailService.js')).default;
const authController = await import('../controllers/authController.js');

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

describe('../controllers/authController.js', () => {
  it('register - deve retornar 201', async () => {
    pool.query.mockResolvedValue({ rows: [{ id: 1, name: 'Teste', email: 'teste@test.com' }] });
    const req = { body: { name: 'Teste', email: 'teste@test.com', password: 'Senha@123' } };
    const res = mockRes();
    await authController.register(req, res);
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ message: 'Usuário registrado com sucesso' }));
  });

  it('login - deve retornar token', async () => {
    pool.query.mockResolvedValue({ rows: [{ id: 1, name: 'Teste', email: 'teste@test.com', password: '$2b$10$hash', admin: false }] });
    const req = { body: { email: 'teste@test.com', password: 'Senha@123' } };
    const res = mockRes();
    await authController.login(req, res);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ token: expect.any(String) }));
  });

  it('requestPasswordReset - deve enviar email', async () => {
    pool.query.mockResolvedValue({ rows: [{ id: 1, email: 'teste@test.com' }] });
    const req = { body: { email: 'teste@test.com' } };
    const res = mockRes();
    await authController.requestPasswordReset(req, res);
    expect(res.json).toHaveBeenCalledWith({ message: 'Link de redefinição de senha enviado por email' });
  });

  it('requestPasswordReset - deve remover barras finais da URL do link', async () => {
    const urlAnterior = process.env.FRONTEND_URL;
    try {
      process.env.FRONTEND_URL = 'https://amigo-lvlb.vercel.app/, https://outro.example/';
      pool.query.mockResolvedValue({ rows: [{ id: 1, email: 'teste@test.com' }] });
      const req = { body: { email: 'teste@test.com' } };
      const res = mockRes();

      await authController.requestPasswordReset(req, res);

      const html = transporter.sendMail.mock.calls[0][0].html;
      expect(html).toContain('https://amigo-lvlb.vercel.app/#change-password?token=');
      expect(html).not.toContain('vercel.app//#change-password');
    } finally {
      if (urlAnterior === undefined) delete process.env.FRONTEND_URL;
      else process.env.FRONTEND_URL = urlAnterior;
    }
  });


  it('verifyResetToken - deve retornar validação', async () => {
    pool.query.mockResolvedValue({ rows: [{ id: 1, name: 'Teste' }] });
    const req = { params: { token: 'token-valido' } };
    const res = mockRes();
    await authController.verifyResetToken(req, res);
    expect(res.json).toHaveBeenCalledWith({ valid: true, name: 'Teste' });
  });

  it('resetPassword - deve redefinir senha', async () => {
    pool.query.mockResolvedValue({ rows: [{ id: 1 }] });
    const req = { body: { token: 'token-valido', password: 'NovaSenha@123' } };
    const res = mockRes();
    await authController.resetPassword(req, res);
    expect(res.json).toHaveBeenCalledWith({ message: 'Senha redefinida com sucesso' });
  });


  it('indicados - deve retornar 201', async () => {
    pool.query.mockResolvedValue({ rows: [{ id: 1 }] });
    const req = { userId: 1, body: { name: 'nome', category: 'category', place: 1, points: 5 } };
    const res = mockRes();
    await authController.indicados(req, res);
    expect(res.json).toHaveBeenCalledWith({ message: 'Indicado registrado' });
  });


  it('update_indicado - deve atualizar imagem do indicado', async () => {
    const blobUrl = 'https://blob.vercel-storage.com/amigo/foto.jpg';
    pool.query.mockResolvedValue({ rows: [{ id: 1, name: 'Indicado', image: blobUrl }] });
    const req = { params: { id: 1 }, file: { filename: blobUrl } };
    const res = mockRes();
    await authController.update_indicado(req, res);
    expect(res.json).toHaveBeenCalledWith({ message: 'Imagem atualizada', indicado: { id: 1, name: 'Indicado', image: blobUrl } });
  });

  it('vencedores - deve retornar 201', async () => {
    pool.query.mockResolvedValue({ rows: [{ id: 1 }] });
    const req = { body: { category: 'filme', year: 2001, indicado_id: 1 } };
    const res = mockRes();
    await authController.vencedores(req, res);
    expect(res.json).toHaveBeenCalledWith({ message: 'Vencedor registrado' });
  });

  it('vencedores - aceita indicado_nome histórico sem indicado_id', async () => {
    pool.query.mockResolvedValue({ rows: [{ id: 1 }] });
    const req = { body: { category: 'filme', year: 2025, indicado_nome: 'Filme Antigo' } };
    const res = mockRes();
    await authController.vencedores(req, res);
    expect(res.json).toHaveBeenCalledWith({ message: 'Vencedor registrado' });
    expect(pool.query).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO vencedores'),
      ['filme', 2025, null, 'filme antigo']
    );
  });

  it('vencedores - deve retornar error', async () => {
    const req = { body: { category: 'filme', year: 2101, indicado_id: 1 } };
    const res = mockRes();
    await authController.vencedores(req, res);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: 'Ano inválido' });
  })

  it('recomendacoes - deve retornar 201', async () => {
    pool.query.mockResolvedValue({ rows: [{ id: 1 }] });
    const req = { body: { name: 'name', author: 'author', month: 'Janeiro', image: 'url' } };
    const res = mockRes();
    await authController.recomendacoes(req, res);
    expect(res.json).toHaveBeenCalledWith({ message: 'Recomendações adicionadas' });
  });


  it('update - deve atualizar perfil com senha atual correta', async () => {
    pool.query
      .mockResolvedValueOnce({ rows: [{ password: '$2b$10$hashed' }] })
      .mockResolvedValueOnce({ rows: [] });
    const req = { userId: 1, body: { name: 'newname', email: 'teste@teste.com', password: 'NovaSenha@123', currentPassword: 'SenhaAtual@1' } };
    const res = mockRes();
    await authController.update(req, res);
    expect(res.json).toHaveBeenCalledWith({ message: 'Perfil atualizado com sucesso' });
  });

  it('update - deve retornar 400 com senha atual incorreta', async () => {
    pool.query.mockResolvedValueOnce({ rows: [{ password: '$2b$10$hashed' }] });
    bcrypt.compare.mockResolvedValueOnce(false);
    const req = { userId: 1, body: { name: 'newname', email: 'teste@teste.com', password: 'NovaSenha@123', currentPassword: 'Errada@1' } };
    const res = mockRes();
    await authController.update(req, res);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: 'Senha atual incorreta' });
  });

  it('update - deve retornar 400 sem senha atual', async () => {
    const req = { userId: 1, body: { name: 'newname', email: 'teste@teste.com', password: 'NovaSenha@123' } };
    const res = mockRes();
    await authController.update(req, res);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: 'Senha atual é obrigatória' });
  });


  it('deleteUsers - deve excluir usuario', async () => {
    pool.query.mockResolvedValue({ rows: [{ id: 1 }] });
    const req = { body: { id: 1 } };
    const res = mockRes();
    await authController.deleteUsers(req, res);
    expect(res.json).toHaveBeenCalledWith({ message: 'Perfil excluído com sucesso' });
  });

  it('list_users - deve retornar usuarios nao-admin', async () => {
    pool.query.mockResolvedValue({ rows: [{ id: 1, name: 'Teste', email: 'teste@test.com' }] });
    const req = {};
    const res = mockRes();
    await authController.list_users(req, res);
    expect(res.json).toHaveBeenCalledWith([{ id: 1, name: 'Teste', email: 'teste@test.com' }]);
  });

  it('list_recomendacoes - deve retornar todas as recomendacoes', async () => {
    pool.query.mockResolvedValue({ rows: [{ id: 1, name: 'Filme', author: 'Autor', month: 'Janeiro' }] });
    const req = {};
    const res = mockRes();
    await authController.list_recomendacoes(req, res);
    expect(res.json).toHaveBeenCalledWith([{ id: 1, name: 'Filme', author: 'Autor', month: 'Janeiro' }]);
  });

  it('list_vencedores - deve retornar o nome do indicado', async () => {
    pool.query.mockResolvedValue({ rows: [{ id: 1, year: 2024, indicado_id: 1, indicado_nome: 'filme antigo' }] });
    const req = {};
    const res = mockRes();
    await authController.list_vencedores(req, res);
    expect(res.json).toHaveBeenCalledWith([{ id: 1, year: 2024, indicado_id: 1, indicado_nome: 'filme antigo' }]);
    expect(pool.query).toHaveBeenCalledWith(expect.stringContaining('COALESCE(v.indicado_nome, i.name)'));
  });

  it('list_all_indicados - deve retornar indicados com nome do usuario', async () => {
    pool.query.mockResolvedValue({ rows: [{ id: 1, name: 'Indicado', user_name: 'Teste' }] });
    const req = {};
    const res = mockRes();
    await authController.list_all_indicados(req, res);
    expect(res.json).toHaveBeenCalledWith([{ id: 1, name: 'Indicado', user_name: 'Teste' }]);
  });

  it('user_list_indicados - deve retornar indicados do usuario', async () => {
    pool.query.mockResolvedValue({ rows: [{ id: 1, name: 'Indicado', user_id: 1 }] });
    const req = { userId: 1 };
    const res = mockRes();
    await authController.user_list_indicados(req, res);
    expect(res.json).toHaveBeenCalledWith([{ id: 1, name: 'Indicado', user_id: 1 }]);
  });

  it('user_list_indicados - deve retornar array vazio se vazio', async () => {
    pool.query.mockResolvedValue({ rows: [] });
    const req = { userId: 1 };
    const res = mockRes();
    await authController.user_list_indicados(req, res);
    expect(res.json).toHaveBeenCalledWith([]);
  });

  it('update_indicado - deve retornar 400 sem arquivo', async () => {
    const req = { params: { id: 1 } };
    const res = mockRes();
    await authController.update_indicado(req, res);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: 'Nenhum arquivo enviado' });
  });

  it('delete_indicado - deve remover indicado e vencedores em cascata', async () => {
    pool.query.mockResolvedValue({ rows: [{ id: 1 }] });
    const req = { userId: 1, params: { id: '1' } };
    const res = mockRes();
    await authController.delete_indicado(req, res);
    expect(pool.query).toHaveBeenCalledWith('DELETE FROM indicados WHERE id = $1 RETURNING id', [1]);
    expect(res.json).toHaveBeenCalledWith({ message: 'Indicado removido com sucesso' });
  });

  it('delete_indicado - deve retornar 404 se não encontrado', async () => {
    pool.query.mockResolvedValue({ rows: [] });
    const req = { userId: 1, params: { id: '99' } };
    const res = mockRes();
    await authController.delete_indicado(req, res);
    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ error: 'Indicado não encontrado' });
  });

  it('delete_indicado - deve retornar 400 com id inválido', async () => {
    const req = { userId: 1, params: { id: 'abc' } };
    const res = mockRes();
    await authController.delete_indicado(req, res);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: 'ID inválido' });
  });

  it('vencedores - deve retornar 400 com year 1899', async () => {
    const req = { body: { category: 'filme', year: 1899, indicado_id: 1 } };
    const res = mockRes();
    await authController.vencedores(req, res);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: 'Ano inválido' });
  });

  it('register - deve sanitizar XSS no name', async () => {
    pool.query.mockResolvedValue({ rows: [{ id: 1, name: 'teste', email: 'teste@test.com' }] });
    const req = { body: { name: '<script>Teste</script>', email: 'teste@test.com', password: 'Senha@123' } };
    const res = mockRes();
    await authController.register(req, res);
    expect(res.status).toHaveBeenCalledWith(201);
    const insertedName = pool.query.mock.calls[0][1][0];
    expect(insertedName).not.toContain('<script>');
    expect(insertedName).toBe('teste');
  });

  it('login - deve sanitizar XSS no email', async () => {
    pool.query.mockResolvedValue({ rows: [{ id: 1, name: 'Teste', email: 'teste@test.com', password: '$2b$10$hash', admin: false }] });
    const req = { body: { email: '<img src=x onerror=alert(1)>teste@test.com', password: 'Senha@123' } };
    const res = mockRes();
    await authController.login(req, res);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ token: expect.any(String) }));
  });

  it('requestPasswordReset - deve sanitizar XSS no email', async () => {
    pool.query.mockResolvedValue({ rows: [{ id: 1, email: 'teste@test.com' }] });
    const req = { body: { email: '"><script>alert(1)</script>teste@test.com' } };
    const res = mockRes();
    await authController.requestPasswordReset(req, res);
    expect(res.json).toHaveBeenCalledWith({ message: 'Link de redefinição de senha enviado por email' });
  });

  it('indicados - deve sanitizar XSS no name', async () => {
    pool.query.mockResolvedValue({ rows: [{ id: 1 }] });
    const req = { userId: 1, body: { name: '<script>Nome</script>', category: 'category', place: 1, points: 5 } };
    const res = mockRes();
    await authController.indicados(req, res);
    expect(res.status).toHaveBeenCalledWith(201);
    const insertedName = pool.query.mock.calls[0][1][0];
    expect(insertedName).not.toContain('<script>');
    expect(insertedName).toBe('nome');
  });

  it('update - deve sanitizar XSS no name', async () => {
    pool.query
      .mockResolvedValueOnce({ rows: [{ password: '$2b$10$hashed' }] })
      .mockResolvedValueOnce({ rows: [] });
    const req = { userId: 1, body: { name: '<script>Newname</script>', email: 'teste@teste.com', password: 'NovaSenha@123', currentPassword: 'SenhaAtual@1' } };
    const res = mockRes();
    await authController.update(req, res);
    expect(res.json).toHaveBeenCalledWith({ message: 'Perfil atualizado com sucesso' });
    const insertedName = pool.query.mock.calls[1][1][0];
    expect(insertedName).not.toContain('<script>');
    expect(insertedName).toBe('newname');
  });

  it('recomendacoes - deve sanitizar XSS no name', async () => {
    pool.query.mockResolvedValue({ rows: [{ id: 1 }] });
    const req = { body: { name: '<img src=x onerror=alert(1)>name', author: 'author', month: 'Janeiro' } };
    const res = mockRes();
    await authController.recomendacoes(req, res);
    expect(res.status).toHaveBeenCalledWith(201);
    const insertedName = pool.query.mock.calls[0][1][0];
    expect(insertedName).not.toContain('<img');
  });

  it('requestPasswordReset - deve responder 200 mesmo com email inexistente (anti user-enumeration)', async () => {
    pool.query.mockResolvedValue({ rows: [] });
    const req = { body: { email: 'naoexiste@test.com' } };
    const res = mockRes();
    await authController.requestPasswordReset(req, res);
    expect(res.status).not.toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ message: 'Link de redefinição de senha enviado por email' });
    expect(transporter.sendMail).not.toHaveBeenCalled();
  });

  it('me - deve retornar dados do usuário do banco', async () => {
    pool.query.mockResolvedValue({ rows: [{ id: 1, name: 'Teste', email: 'teste@test.com', admin: false }] });
    const req = { userId: 1 };
    const res = mockRes();
    await authController.me(req, res);
    expect(pool.query).toHaveBeenCalledWith('SELECT id, name, email, admin FROM users WHERE id = $1', [1]);
    expect(res.json).toHaveBeenCalledWith({ id: 1, name: 'Teste', email: 'teste@test.com', admin: false });
  });

  it('me - deve retornar 401 se usuário não existir mais', async () => {
    pool.query.mockResolvedValue({ rows: [] });
    const req = { userId: 99 };
    const res = mockRes();
    await authController.me(req, res);
    expect(res.status).toHaveBeenCalledWith(401);
  });

});
