import { readdir, readFile } from 'node:fs/promises';
import { expect, it } from 'vitest';
it('mantém todo o domínio independente dos adaptadores', async () => {
  async function visit(dir: URL): Promise<void> {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const path = new URL(entry.name + (entry.isDirectory() ? '/' : ''), dir);
      if (entry.isDirectory()) await visit(path);
      else if (entry.name.endsWith('.ts')) expect(await readFile(path, 'utf8')).not.toMatch(/(?:from\s*|import\s*\()['"](?:express|@prisma\/client|argon2|jose)/);
    }
  }
  await visit(new URL('../src/dominio/', import.meta.url));
});
