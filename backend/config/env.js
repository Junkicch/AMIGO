import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// `.env.local` é gerado por `vercel env pull` e contém as credenciais OIDC
// do Vercel Blob. Ele tem prioridade sobre `.env`. Variáveis já presentes
// no processo (ex.: enviadas pela própria Vercel) nunca são sobrescritas.
dotenv.config({ path: path.join(backendRoot, '.env.local'), quiet: true });
dotenv.config({ path: path.join(backendRoot, '.env'), quiet: true });
