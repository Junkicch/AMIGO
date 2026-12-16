import { describe, it, expect } from '@jest/globals';
import router from '../routes/authRoutes.js';
import rateLimiter from '../middleware/rateLimiter.js';

const handlersFor = (path) => {
  const layer = router.stack.find((item) => item.route?.path === path);
  return layer ? layer.route.stack.map((routeLayer) => routeLayer.handle) : [];
};

describe('../routes/authRoutes.js', () => {
  it('não aplica rateLimiter nas rotas de redefinição de senha', () => {
    expect(handlersFor('/request-password-reset')).not.toContain(rateLimiter);
    expect(handlersFor('/reset-password')).not.toContain(rateLimiter);
  });

  it('mantém rateLimiter no login', () => {
    expect(handlersFor('/login')).toContain(rateLimiter);
  });
});