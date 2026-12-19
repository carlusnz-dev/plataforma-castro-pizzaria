import { createHash } from 'node:crypto';
import type { Clock, LoginRateLimiter } from '../../dominio/iam/ports.js';
export class InMemoryLoginRateLimiter implements LoginRateLimiter {
  private entries = new Map<string, number[]>();
  constructor(private readonly clock: Clock = { now: () => new Date() }, private readonly maxKeys = 10000) {}
  private keys(ip: string, identifier: string): [string, string] { const hash = (value: string) => createHash('sha256').update(value).digest('hex'); return [hash(`pair:${ip}\0${identifier}`), hash(`ip:${ip}`)]; }
  private get(key: string): number[] { const cutoff = this.clock.now().getTime() - 15 * 60_000; const current = (this.entries.get(key) ?? []).filter(time => time > cutoff); if (current.length) this.entries.set(key, current); else this.entries.delete(key); return current; }
  isBlocked(ip: string, identifier: string): boolean { const [pair, ipKey] = this.keys(ip, identifier); return this.get(pair).length >= 5 || this.get(ipKey).length >= 20; }
  failure(ip: string, identifier: string): void { for (const key of this.keys(ip, identifier)) { const items = this.get(key); items.push(this.clock.now().getTime()); if (items.length > 20) items.shift(); if (!this.entries.has(key) && this.entries.size >= this.maxKeys) this.entries.delete(this.entries.keys().next().value!); this.entries.set(key, items); } }
  reset(ip: string, identifier: string): void { this.entries.delete(this.keys(ip, identifier)[0]); }
}
