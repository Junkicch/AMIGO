import pool from '../config/db.js';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';

export const login = async (req, res) => {
  try {
    const { name, password } = req.body;
    const result = await pool.query('SELECT * FROM users WHERE name = $1', [name]);

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Credenciais inválidas' });
    }

    const user = result.rows[0];
    const validPassword = await bcrypt.compare(password, user.password);

    if (!validPassword) {
      return res.status(401).json({ error: 'Credenciais inválidas' });
    }

    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '24h' });
    res.json({ token, user: { id: user.id, name: user.name, admin: user.admin } });
  } catch (error) {
    res.status(500).json({ error: 'Erro no servidor' });
  }
};

export const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await pool.query(
      'INSERT INTO users (name, email, password, admin) VALUES ($1, $2, $3, false) RETURNING id, name, email',
      [name, email, hashedPassword]
    );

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
    const { email } = req.body;
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Email não encontrado' });
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenExpiry = new Date(Date.now() + 3600000); // 1 hora

    await pool.query(
      'UPDATE users SET reset_token = $1, reset_token_expiry = $2 WHERE email = $3',
      [resetToken, resetTokenExpiry, email]
    );

    const resetLink = `http://localhost:5173/#reset-password?token=${resetToken}`;
    
    // Em produção, aqui seria enviado o email
    // Por enquanto, retornamos o link para teste
    res.json({ 
      message: 'Link de redefinição de senha enviado',
      resetLink // Remover em produção
    });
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
    
    const result = await pool.query(
      'SELECT * FROM users WHERE reset_token = $1 AND reset_token_expiry > NOW()',
      [token]
    );

    if (result.rows.length === 0) {
      return res.status(400).json({ error: 'Token inválido ou expirado' });
    }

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

export const indicados = async (req, res) => {
  try {
    const { name, category, place, points, user_id, image } = req.body;
    const result = await pool.query(
      'INSERT INTO indicados (name, category, place, points, user_id, image) VALUES ($1, $2, $3, $4, $5, $6) RETURNING name, place',
      [name, category, place, points, user_id, image || null]
    );
    res.status(201).json({ message: 'Indicado registrado' });
  } catch (error) {
    res.status(500).json({ error: 'Erro no servidor' });
  }
};

export const vencedores = async (req, res) => {
  try {
    const { year, indicado_id } = req.body;
    const result = await pool.query(
      'INSERT INTO vencedores (year, indicado_id) VALUES ($1, $2) RETURNING id, year',
      [year, indicado_id]
    );
    res.status(201).json({ message: 'Vencedor registrado' });
  } catch (error) {
    res.status(500).json({ error: 'Erro no servidor' });
  }
};

export const recomendacoes = async (req, res) => {
  try {
    const { name, author, month, image } = req.body;
    const result = await pool.query(
      'INSERT INTO recomendações (name, author, month, image) VALUES ($1, $2, $3, $4) RETURNING name, month',
      [name, author, month, image || null]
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
    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Sem indicados' });
    }

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Erro no servidor' });
  }
};

export const update_indicado = async (req, res) => {
  try {
    const { id } = req.params;
    const { image } = req.body;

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


