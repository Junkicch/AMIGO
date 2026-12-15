import app from './app.js';
import pool from './config/db.js';

const PORT = process.env.PORT || 3001;

export function startServer() {
  const server = app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
  });

  let shuttingDown = false;

  const shutdown = (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`Encerrando servidor (${signal})...`);

    server.close(async () => {
      try {
        await pool.end();
        process.exit(0);
      } catch (err) {
        console.error('Erro ao fechar o pool de conexões:', err.message);
        process.exit(1);
      }
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  return server;
}

export default app;
