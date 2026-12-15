import 'dotenv/config';
import pg from 'pg';

// Nos testes, mantém o comportamento anterior (DB_* locais) para não exigir
// acesso de rede ao Neon. Em dev/produção, DATABASE_URL tem prioridade.
const connectionString =
  process.env.NODE_ENV === 'test' ? '' : process.env.DATABASE_URL?.trim();

const options = connectionString
  ? {
      connectionString,
      // Neon exige TLS. A URL pode conter sslmode=require; isso mantém
      // o comportamento correto também quando ela é trocada manualmente.
      ssl: connectionString.includes('sslmode=disable') ? false : { require: true },
    }
  : {
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      host: process.env.DB_HOST,
      port: process.env.DB_PORT ? Number(process.env.DB_PORT) : undefined,
      database: process.env.DB_NAME,
      ssl: process.env.DB_SSL === 'true' ? { require: true } : undefined,
    };

const pool = new pg.Pool(options);

pool.on('error', (err) => {
  console.error('Erro inesperado no pool de conexão:', err.message);
});

export default pool;
