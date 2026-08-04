import pool from '../config/db.js';

export async function log(userId, action, details = {}, req = null) {
  try {
    const ip = req?.ip || req?.headers?.['x-forwarded-for'] || 'unknown';
    const userAgent = req?.headers?.['user-agent'] || 'unknown';

    await pool.query(
      `INSERT INTO audit_logs (user_id, action, details, ip_address, user_agent)
       VALUES ($1, $2, $3, $4, $5)`,
      [userId, action, JSON.stringify(details), ip, userAgent]
    );
  } catch (error) {
    // Nunca deixa falha de log derrubar a requisição principal
    console.error('Erro ao registrar log:', error.message);
  }
}
