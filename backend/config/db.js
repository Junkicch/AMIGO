import 'dotenv/config';
import pg from 'pg';

// Nos testes, usa um Postgres local explícito para não exigir acesso de rede
// ao Neon (o DB_HOST do .env pode estar apontando para o Neon).
// Em dev/produção, DATABASE_URL tem prioridade.
const isTest = process.env.NODE_ENV === 'test';
const connectionString = isTest ? '' : process.env.DATABASE_URL?.trim();

const options = connectionString
  ? {
      connectionString,
      // Neon exige TLS. A URL pode conter sslmode=require; isso mantém
      // o comportamento correto também quando ela é trocada manualmente.
      ssl: connectionString.includes('sslmode=disable') ? false : { require: true },
    }
  : isTest
    ? {
        user: process.env.TEST_DB_USER || 'amigo',
        password: process.env.TEST_DB_PASSWORD || 'amigo',
        host: process.env.TEST_DB_HOST || '127.0.0.1',
        port: Number(process.env.TEST_DB_PORT || 5433),
        database: process.env.TEST_DB_NAME || 'amigo_db',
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
