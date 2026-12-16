import '../config/env.js';
import bcrypt from 'bcrypt';
import pool from '../config/db.js';

const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.SEED_ADMIN_PASSWORD;

if (!email || !password) {
  console.log('[seed] SEED_ADMIN_EMAIL/PASSWORD não definidos; pulando.');
  process.exit(0);
}

try {
  const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);

  if (existing.rowCount > 0) {
    console.log(`[seed] Admin já existe: ${email}`);
  } else {
    // Hash bcrypt é aceito pelo trigger validar_senha() do schema.
    const hash = await bcrypt.hash(password, 10);
    await pool.query(
      'INSERT INTO users (name, email, password, admin) VALUES ($1, $2, $3, true)',
      ['admin', email, hash]
    );
    console.log(`[seed] Admin criado: ${email}`);
  }
} catch (error) {
  console.error('[seed] Falha ao criar admin:', error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
