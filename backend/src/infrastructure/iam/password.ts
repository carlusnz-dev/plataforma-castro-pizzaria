import * as argon2 from 'argon2';
import { AuthError } from '../../dominio/iam/errors.js';
let active = 0; const queue: Array<() => void> = [];
async function bounded<T>(work: () => Promise<T>): Promise<T> { if (active >= 4) { if (queue.length >= 32) throw new AuthError('RATE_LIMITED'); await new Promise<void>(resolve => queue.push(resolve)); } else active++; try { return await work(); } finally { const next = queue.shift(); if (next) next(); else active--; } }
export const hashPassword = (password: string) => bounded(() => argon2.hash(password, { type: argon2.argon2id, memoryCost: 19 * 1024, timeCost: 2, parallelism: 1 }));
export const verifyPassword = (hash: string, password: string) => bounded(() => argon2.verify(hash, password).catch(() => false));
