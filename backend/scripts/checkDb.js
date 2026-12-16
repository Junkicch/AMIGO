import '../config/env.js';
import pool from '../config/db.js';

try {
  const result = await pool.query('SELECT current_database() AS database, current_user AS role');
  const { database, role } = result.rows[0];
  console.log(`[check:db] conexão OK com ${database} como ${role}`);
} catch (error) {
  console.error(`[check:db] falha na conexão: ${error.message}`);
  process.exitCode = 1;
} finally {
  await pool.end();
}
