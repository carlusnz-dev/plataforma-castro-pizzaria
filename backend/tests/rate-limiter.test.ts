import { expect, it } from 'vitest';
import { InMemoryLoginRateLimiter } from '../src/infrastructure/iam/rate-limiter.js';

it('limita o par sem bloquear a mesma conta em outro IP', () => {
  const limiter = new InMemoryLoginRateLimiter();
  for (let i = 0; i < 5; i++) limiter.failure('ip-a', 'user-a');
  expect(limiter.isBlocked('ip-a', 'user-a')).toBe(true);
  expect(limiter.isBlocked('ip-b', 'user-a')).toBe(false);
  expect(limiter.isBlocked('ip-a', 'user-b')).toBe(false);
  limiter.reset('ip-a', 'user-a');
  expect(limiter.isBlocked('ip-a', 'user-a')).toBe(false);
  for (let i = 0; i < 15; i++) limiter.failure('ip-a', `other-${i}`);
  expect(limiter.isBlocked('ip-a', 'user-a')).toBe(true);
});

it('limita o IP após 20 falhas mesmo após login válido e libera ao fim da janela', () => {
  let now = 0; const limiter = new InMemoryLoginRateLimiter({ now: () => new Date(now) });
  for (let i = 0; i < 19; i++) limiter.failure('ip-a', `user-${i}`);
  limiter.reset('ip-a', 'valid-user');
  expect(limiter.isBlocked('ip-a', 'valid-user')).toBe(false);
  limiter.failure('ip-a', 'user-19');
  limiter.reset('ip-a', 'valid-user');
  expect(limiter.isBlocked('ip-a', 'valid-user')).toBe(true);
  expect(limiter.isBlocked('ip-b', 'valid-user')).toBe(false);
  now += 15 * 60_000;
  expect(limiter.isBlocked('ip-a', 'valid-user')).toBe(false);
});
