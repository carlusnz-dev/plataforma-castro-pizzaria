import { randomBytes } from 'node:crypto';
import { hashPassword } from './password.js';
export function createSyntheticHash(): () => Promise<string> { let pending: Promise<string> | undefined; return () => pending ??= hashPassword(randomBytes(32).toString('base64url')); }
