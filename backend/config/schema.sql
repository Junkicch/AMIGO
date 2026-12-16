CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  password VARCHAR(255) NOT NULL,
  admin BOOLEAN NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_token VARCHAR(255);
ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_token_expiry TIMESTAMP;
ALTER TABLE users ADD COLUMN IF NOT EXISTS locked BOOLEAN DEFAULT false;
ALTER TABLE users ADD COLUMN IF NOT EXISTS failed_attempts INTEGER DEFAULT 0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS email VARCHAR(255) UNIQUE NOT NULL;

CREATE TABLE indicados (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  category VARCHAR(100) NOT NULL,
  place INTEGER NOT NULL,
  points INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  image VARCHAR(500),
  voting BOOLEAN NOT NULL DEFAULT false,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

ALTER TABLE indicados ADD COLUMN IF NOT EXISTS voting BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE vencedores (
  id SERIAL PRIMARY KEY,
  category VARCHAR(100) NOT NULL,
  year INTEGER NOT NULL,
  -- Premiações atuais usam indicado_id; registros históricos podem usar apenas indicado_nome.
  indicado_id INTEGER,
  indicado_nome VARCHAR(100),
  FOREIGN KEY (indicado_id) REFERENCES indicados(id) ON DELETE CASCADE,
  CONSTRAINT vencedores_indicado_check CHECK (
    indicado_id IS NOT NULL OR (indicado_nome IS NOT NULL AND btrim(indicado_nome) <> '')
  )
);

-- Votos: um usuário vota no máximo uma vez por indicado (último voto vence)
CREATE TABLE votes (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL,
  indicado_id INTEGER NOT NULL,
  place INTEGER NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (indicado_id) REFERENCES indicados(id) ON DELETE CASCADE,
  UNIQUE (user_id, indicado_id)
);

CREATE OR REPLACE FUNCTION validar_senha()
RETURNS TRIGGER AS $$
BEGIN
  -- O backend grava o hash bcrypt, não a senha em claro.
  -- A validação de força da senha é feita no controller; aqui só
  -- protege inserções diretas no banco com senha não-hasheada.
  IF NEW.password ~ '^\$2[aby]\$' THEN
    RETURN NEW;
  END IF;

  IF LENGTH(NEW.password) < 8 THEN
    RAISE EXCEPTION 'Senha deve ter pelo menos 8 caracteres';
  END IF;

  IF NEW.password !~ '[A-Z]' THEN
    RAISE EXCEPTION 'Senha deve ter pelo menos 1 letra maiúscula';
  END IF;

  IF NEW.password !~ '[0-9]' THEN
    RAISE EXCEPTION 'Senha deve ter pelo menos 1 número';
  END IF;

  IF NEW.password !~ '[^a-zA-Z0-9]' THEN
    RAISE EXCEPTION 'Senha deve ter pelo menos 1 símbolo';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_validar_senha
  BEFORE INSERT OR UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION validar_senha();

CREATE TABLE config (
  key VARCHAR(50) PRIMARY KEY,
  value INTEGER NOT NULL
);

INSERT INTO config (key, value) VALUES ('ultimo_ano', EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER);

CREATE TABLE recomendações (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  author VARCHAR(100) NOT NULL,
  month VARCHAR(50) NOT NULL,
  image VARCHAR(500)
);

CREATE OR REPLACE FUNCTION limpar_recomendacoes_ano()
RETURNS TRIGGER AS $$
DECLARE
  ano_atual INTEGER;
  ultimo_ano INTEGER;
BEGIN
  ano_atual := EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER;
  SELECT value INTO ultimo_ano FROM config WHERE key = 'ultimo_ano';

  IF ano_atual > ultimo_ano THEN
    TRUNCATE TABLE recomendações;
    UPDATE config SET value = ano_atual WHERE key = 'ultimo_ano';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_limpar_recomendacoes
  AFTER INSERT ON vencedores
  FOR EACH ROW
  EXECUTE FUNCTION limpar_recomendacoes_ano();

CREATE TABLE audit_logs (
  id SERIAL PRIMARY KEY,
  user_id         INTEGER,
  action          VARCHAR(100),
  details         TEXT,
  ip_address      VARCHAR(100),
  user_agent      TEXT,
  created_at      TIMESTAMP DEFAULT NOW()
);
