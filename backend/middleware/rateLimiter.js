import pool from '../config/db.js';

const MAX_ATTEMPTS = 3;

export default async (req, res, next) => {
  const { email } = req.body;

  if (!email) {
    return next();
  }

  try {
    const result = await pool.query(
      'SELECT locked, failed_attempts FROM users WHERE email = $1',
      [email.toLowerCase()]
    );

    if (result.rows.length > 0 && result.rows[0].locked) {
      return res.status(403).json({
        error: 'Conta bloqueada. Altere sua senha para desbloquear.',
        locked: true
      });
    }
  } catch (error) {
    // Ignora erro e deixa passar
  }

  const originalJson = res.json.bind(res);
  res.json = async (body) => {
    if (res.statusCode === 401) {
      try {
        const userResult = await pool.query(
          'SELECT id, locked, failed_attempts FROM users WHERE email = $1',
          [email.toLowerCase()]
        );

        if (userResult.rows.length > 0) {
          const user = userResult.rows[0];
          const newAttempts = user.failed_attempts + 1;

          if (newAttempts >= MAX_ATTEMPTS) {
            await pool.query(
              'UPDATE users SET locked = true, failed_attempts = $1 WHERE id = $2',
              [newAttempts, user.id]
            );
          } else {
            await pool.query(
              'UPDATE users SET failed_attempts = $1 WHERE id = $2',
              [newAttempts, user.id]
            );
          }
        }
      } catch (error) {
        // Ignora erro
      }
    } else if (res.statusCode === 200 && body.token) {
      try {
        await pool.query(
          'UPDATE users SET failed_attempts = 0 WHERE email = $1',
          [email.toLowerCase()]
        );
      } catch (error) {
        // Ignora erro
      }
    }

    return originalJson(body);
  };

  next();
};
