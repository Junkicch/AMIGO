import pool from '../config/db.js';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import transporter from '../services/emailService.js';
import xss from 'xss';
import { log } from '../services/auditService.js';

export const login = async (req, res) => {
  try {
    let { email, password } = req.body;
    email = xss(email?.trim().toLowerCase());

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
      return res.status(400).json({ error: 'Email inválido' });
    }

    if (!password || password.length < 1) {
      return res.status(400).json({ error: 'Senha é obrigatória' });
    }

    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);

    if (result.rows.length === 0) {
      await log(null, 'LOGIN_FAILED', { email, reason: 'user_not_found' }, req);
      return res.status(401).json({ error: 'Credenciais inválidas' });
    }

    const user = result.rows[0];
    const validPassword = await bcrypt.compare(password, user.password);

    if (!validPassword) {
      await log(null, 'LOGIN_FAILED', { email, reason: 'password_invalid' }, req);
      return res.status(401).json({ error: 'Credenciais inválidas' });
    }

    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '24h' });
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, admin: user.admin } });
  } catch (error) {
    res.status(500).json({ error: 'Erro no servidor' });
  }
};

export const register = async (req, res) => {
  try {
    let { name, email, password } = req.body;

    name = xss(name?.trim().toLowerCase());
    const nameRegex = /^[a-zA-ZÀ-ÿ\s]{2,50}$/;
    if (!name || !nameRegex.test(name)) {
      return res.status(400).json({ error: 'Nome inválido' });
    }

    email = xss(email?.trim().toLowerCase());
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
      return res.status(400).json({ error: 'Email inválido' });
    }

    if (!password || password.length < 1) {
      return res.status(400).json({ error: 'Senha é obrigatória' });
    }

    if (!password || password.length < 8) {
      return res.status(400).json({ error: 'A senha deve ter pelo menos 8 caracteres' });
    }

    if (!/[A-Z]/.test(password)) {
      return res.status(400).json({ error: 'A senha deve ter pelo menos 1 letra maiúscula' });
    }

    if (!/[0-9]/.test(password)) {
      return res.status(400).json({ error: 'A senha deve ter pelo menos 1 número' });
    }

    if (!/[^a-zA-Z0-9]/.test(password)) {
      return res.status(400).json({ error: 'A senha deve ter pelo menos 1 símbolo' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await pool.query(
      'INSERT INTO users (name, email, password, admin) VALUES ($1, $2, $3, false) RETURNING id, name, email',
      [name, email, hashedPassword]
    );

    await log(null, 'USER_REGISTERED', { name, email }, req);

    res.status(201).json({ message: 'Usuário registrado com sucesso', user: result.rows[0] });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(400).json({ error: 'Email já cadastrado' });
    }
    res.status(500).json({ error: 'Erro no servidor' });
  }
};

export const requestPasswordReset = async (req, res) => {
  try {
    let { email } = req.body;
    email = xss(email?.trim().toLowerCase());
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
      return res.status(400).json({ error: 'Email inválido' });
    }

    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);

    if (result.rows.length === 0) {
      // Responde 200 com a mesma mensagem de sucesso para não revelar
      // se o email existe ou não (prevenção de user enumeration).
      return res.json({ message: 'Link de redefinição de senha enviado por email' });
    }

    await log(result.rows[0]?.id, 'PASSWORD_RESET_REQUESTED', { email }, req);

    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenExpiry = new Date(Date.now() + 3600000); // 1 hora

    await pool.query(
      'UPDATE users SET reset_token = $1, reset_token_expiry = $2 WHERE email = $3',
      [resetToken, resetTokenExpiry, email]
    );

    const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:5173').split(',')[0].trim();
    const resetLink = `${frontendUrl}/#change-password?token=${resetToken}`;

    try {
      await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: email,
        subject: 'Redefinição de senha - AMIGO',
        html: `
          <h1>Redefinição de senha</h1>
          <p>Clique no link abaixo para redefinir sua senha:</p>
          <a href="${resetLink}">${resetLink}</a>
          <p>Se você não solicitou, ignore este email.</p>
          <p>Link expira em 1 hora.</p>
        `,
      });
    } catch (emailError) {
      console.error(`[email] Falha ao enviar para ${email}:`, emailError.message);
      console.log(`[reset] Link de redefinição (fallback): ${resetLink}`);
      if (process.env.NODE_ENV === 'production') {
        return res.status(500).json({ error: 'Erro ao enviar email' });
      }
    }

    res.json({ message: 'Link de redefinição de senha enviado por email' });
  } catch (error) {
    res.status(500).json({ error: 'Erro no servidor' });
  }
};

export const verifyResetToken = async (req, res) => {
  try {
    const { token } = req.params;

    const result = await pool.query(
      'SELECT * FROM users WHERE reset_token = $1 AND reset_token_expiry > NOW()',
      [token]
    );

    if (result.rows.length === 0) {
      return res.status(400).json({ error: 'Token inválido ou expirado' });
    }

    res.json({ valid: true, name: result.rows[0].name });
  } catch (error) {
    res.status(500).json({ error: 'Erro no servidor' });
  }
};

export const resetPassword = async (req, res) => {
  try {
    const { token, password } = req.body;

    if (!password || password.length < 1) {
      return res.status(400).json({ error: 'Senha é obrigatória' });
    }

    if (!password || password.length < 8) {
      return res.status(400).json({ error: 'A senha deve ter pelo menos 8 caracteres' });
    }

    if (!/[A-Z]/.test(password)) {
      return res.status(400).json({ error: 'A senha deve ter pelo menos 1 letra maiúscula' });
    }

    if (!/[0-9]/.test(password)) {
      return res.status(400).json({ error: 'A senha deve ter pelo menos 1 número' });
    }

    if (!/[^a-zA-Z0-9]/.test(password)) {
      return res.status(400).json({ error: 'A senha deve ter pelo menos 1 símbolo' });
    }

    const result = await pool.query(
      'SELECT * FROM users WHERE reset_token = $1 AND reset_token_expiry > NOW()',
      [token]
    );

    if (result.rows.length === 0) {
      return res.status(400).json({ error: 'Token inválido ou expirado' });
    }

    await log(result.rows[0].id, 'PASSWORD_RESET_COMPLETED', { email: result.rows[0].email }, req);

    const hashedPassword = await bcrypt.hash(password, 10);

    await pool.query(
      'UPDATE users SET password = $1, reset_token = NULL, reset_token_expiry = NULL, locked = false, failed_attempts = 0 WHERE id = $2',
      [hashedPassword, result.rows[0].id]
    );

    res.json({ message: 'Senha redefinida com sucesso' });
  } catch (error) {
    res.status(500).json({ error: 'Erro no servidor' });
  }
};

export const me = async (req, res) => {
  try {
    const result = await pool.query('SELECT id, name, email, admin FROM users WHERE id = $1', [req.userId]);

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Usuário não encontrado' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Erro no servidor' });
  }
};

export const indicados = async (req, res) => {
  try {
    let { name, category, place, points } = req.body;

    name = xss(name?.trim().toLowerCase());
    const nameRegex = /^[a-zA-ZÀ-ÿ\s]{2,50}$/;
    if (!name || !nameRegex.test(name)) {
      return res.status(400).json({ error: 'Nome inválido' });
    }

    category = xss(category?.trim().toLowerCase());
    const categoryRegex = /^[a-zA-ZÀ-ÿ\s]{2,50}$/;
    if (!category || !categoryRegex.test(category)) {
      return res.status(400).json({ error: 'Categoria inválida' });
    }

    if (!Number.isInteger(place) || place < 1 || place > 5) {
      return res.status(400).json({ error: 'Posição inválida' });
    }

    if (!Number.isInteger(points) || points < 0 || points > 5) {
      return res.status(400).json({ error: 'Pontos inválidos' });
    }

    const result = await pool.query(
      'INSERT INTO indicados (name, category, place, points, user_id, image) VALUES ($1, $2, $3, $4, $5, NULL) RETURNING name, place',
      [name, category, place, points, req.userId]
    );
    res.status(201).json({ message: 'Indicado registrado' });
  } catch (error) {
    res.status(500).json({ error: 'Erro no servidor' });
  }
};

export const update = async (req, res) => {
  try {
    let { name, email, password, currentPassword } = req.body;

    name = xss(name?.trim().toLowerCase());
    const nameRegex = /^[a-zA-ZÀ-ÿ\s]{2,50}$/;
    if (!name || !nameRegex.test(name)) {
      return res.status(400).json({ error: 'Nome inválido' });
    }

    email = xss(email?.trim().toLowerCase());
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
      return res.status(400).json({ error: 'Email inválido' });
    }

    if (!currentPassword) {
      return res.status(400).json({ error: 'Senha atual é obrigatória' });
    }

    const userResult = await pool.query('SELECT password FROM users WHERE id = $1', [req.userId]);
    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'Usuário não encontrado' });
    }

    const validPassword = await bcrypt.compare(currentPassword, userResult.rows[0].password);
    if (!validPassword) {
      return res.status(400).json({ error: 'Senha atual incorreta' });
    }

    if (password) {
      if (password.length < 8) {
        return res.status(400).json({ error: 'A senha deve ter pelo menos 8 caracteres' });
      }

      if (!/[A-Z]/.test(password)) {
        return res.status(400).json({ error: 'A senha deve ter pelo menos 1 letra maiúscula' });
      }

      if (!/[0-9]/.test(password)) {
        return res.status(400).json({ error: 'A senha deve ter pelo menos 1 número' });
      }

      if (!/[^a-zA-Z0-9]/.test(password)) {
        return res.status(400).json({ error: 'A senha deve ter pelo menos 1 símbolo' });
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      await pool.query(
        'UPDATE users SET name = $1, email = $2, password = $3 WHERE id = $4',
        [name, email, hashedPassword, req.userId]
      );
    } else {
      await pool.query(
        'UPDATE users SET name = $1, email = $2 WHERE id = $3',
        [name, email, req.userId]
      );
    }

    await log(req.userId, 'PROFILE_UPDATED', { name, email }, req);

    res.json({ message: 'Perfil atualizado com sucesso' });
  } catch (error) {
    res.status(500).json({ error: 'Erro no servidor' });
  }
};


export const deleteUsers = async (req, res) => {
  try {
    const { id } = req.body;

    if (!id || !Number.isInteger(id) || id < 1) {
      return res.status(400).json({ error: 'ID inválido' });
    }

    await log(req.userId, 'USER_DELETED', { deletedUserId: id }, req);
    await pool.query('DELETE FROM users WHERE id = $1', [id]);

    res.json({ message: 'Perfil excluído com sucesso' });
  } catch (error) {
    res.status(500).json({ error: 'Erro no servidor' });
  }
};

export const vencedores = async (req, res) => {
  try {
    let { category, year, indicado_id } = req.body;

    category = xss(category?.trim().toLowerCase());
    const categoryRegex = /^[a-zA-ZÀ-ÿ\s]{2,50}$/;
    if (!category || !categoryRegex.test(category)) {
      return res.status(400).json({ error: 'Categoria inválida' });
    }

    if (!Number.isInteger(year) || year < 1900 || year > 2100) {
      return res.status(400).json({ error: 'Ano inválido' });
    }

    if (!Number.isInteger(indicado_id) || indicado_id < 1) {
      return res.status(400).json({ error: 'Indicado inválido' });
    }

    const result = await pool.query(
      'INSERT INTO vencedores (category, year, indicado_id) VALUES ($1, $2, $3) RETURNING id, year',
      [category, year, indicado_id]
    );
    res.status(201).json({ message: 'Vencedor registrado' });
  } catch (error) {
    res.status(500).json({ error: 'Erro no servidor' });
  }
};

export const recomendacoes = async (req, res) => {
  try {
    let { name, author, month } = req.body;

    name = xss(name?.trim().toLowerCase());
    const nameRegex = /^[a-zA-ZÀ-ÿ\s]{2,50}$/;
    if (!name || !nameRegex.test(name)) {
      return res.status(400).json({ error: 'Nome inválido' });
    }

    author = xss(author?.trim().toLowerCase());
    const authorRegex = /^[a-zA-ZÀ-ÿ\s]{2,50}$/;
    if (!author || !authorRegex.test(author)) {
      return res.status(400).json({ error: 'Author inválido' });
    }

    const validMonths = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
      'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
    if (!validMonths.includes(month?.toLowerCase())) {
      return res.status(400).json({ error: 'Mês inválido' });
    }

    const image = req.file ? `/uploads/${req.file.filename}` : null;

    const result = await pool.query(
      'INSERT INTO recomendações (name, author, month, image) VALUES ($1, $2, $3, $4) RETURNING name, month',
      [name, author, month, image]
    );
    res.status(201).json({ message: 'Recomendações adicionadas' });
  } catch (error) {
    res.status(500).json({ error: 'Erro no servidor' });
  }
};

export const list_recomendacoes = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM recomendações');
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Erro no servidor' });
  }
};

export const list_vencedores = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM vencedores');
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Erro no servidor' });
  }
};

export const user_list_indicados = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM indicados WHERE user_id = $1', [req.userId]);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Erro no servidor' });
  }
};

export const delete_indicado = async (req, res) => {
  try {
    const { id } = req.params;
    const indicadoId = parseInt(id, 10);

    if (!Number.isInteger(indicadoId) || indicadoId < 1) {
      return res.status(400).json({ error: 'ID inválido' });
    }

    const result = await pool.query('DELETE FROM indicados WHERE id = $1 RETURNING id', [indicadoId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Indicado não encontrado' });
    }

    await log(req.userId, 'INDICADO_DELETED', { deletedIndicadoId: indicadoId }, req);
    res.json({ message: 'Indicado removido com sucesso' });
  } catch (error) {
    res.status(500).json({ error: 'Erro no servidor' });
  }
};

export const update_indicado = async (req, res) => {
  try {
    const { id } = req.params;

    if (!req.file) {
      return res.status(400).json({ error: 'Nenhum arquivo enviado' });
    }

    const image = `/uploads/${req.file.filename}`;

    const result = await pool.query(
      'UPDATE indicados SET image = $1 WHERE id = $2 RETURNING id, name, image',
      [image, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Indicado não encontrado' });
    }

    res.json({ message: 'Imagem atualizada', indicado: result.rows[0] });
  } catch (error) {
    res.status(500).json({ error: 'Erro no servidor' });
  }
};

export const list_users = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, name, email FROM users WHERE admin = false'
    );
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Erro no servidor' });
  }
};

export const list_all_indicados = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT i.*, u.name as user_name 
      FROM indicados i 
      JOIN users u ON i.user_id = u.id
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Erro no servidor' });
  }
};


