import { readdir, readFile } from 'node:fs/promises';
import { expect, it } from 'vitest';
it('mantém o domínio IAM independente dos adaptadores', async () => { const dir = new URL('../src/dominio/iam/', import.meta.url); for (const name of await readdir(dir)) { const source = await readFile(new URL(name, dir), 'utf8'); expect(source).not.toMatch(/(?:from\s*|import\s*\()['"](?:express|@prisma\/client|argon2|jose)/); } });
