#!/usr/bin/env node
// Verifica a documentação rastreada pelo git:
//  - links relativos quebrados em arquivos .md;
//  - AGENTS.md com no máximo 5120 bytes.

import { execFileSync } from 'node:child_process';
import { existsSync, statSync, readFileSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import process from 'node:process';

const MAX_AGENTS_BYTES = 5120;
const root = resolve(execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim());

const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' })
  .split('\0')
  .filter((file) => file.toLowerCase().endsWith('.md'));

const inlineLink = /!?\[[^\]]*\]\(\s*(<[^>]*>|[^)\s]+)(?:\s+(?:"[^"]*"|'[^']*'|\([^)]*\)))?\s*\)/g;
const referenceLink = /^\s{0,3}\[[^\]]+\]:\s*(<[^>]*>|\S+)/;

function stripCode(content) {
  const lines = [];
  let fence = null;
  for (const line of content.split('\n')) {
    const match = /^\s{0,3}(`{3,}|~{3,})/.exec(line);
    if (match) {
      if (fence === null) fence = match[1][0];
      else if (match[1][0] === fence) fence = null;
      lines.push('');
      continue;
    }
    lines.push(fence === null ? line.replace(/`[^`]*`/g, '') : '');
  }
  return lines;
}

function isExternalOrAnchor(target) {
  return target === '' || target.startsWith('#') || /^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith('//');
}

const errors = [];

for (const file of tracked) {
  const absolute = join(root, file);
  if (!existsSync(absolute)) continue;
  const lines = stripCode(readFileSync(absolute, 'utf8'));

  lines.forEach((line, index) => {
    const targets = [];
    for (const match of line.matchAll(inlineLink)) targets.push(match[1]);
    const ref = referenceLink.exec(line);
    if (ref) targets.push(ref[1]);

    for (const raw of targets) {
      const target = raw.replace(/^<|>$/g, '');
      if (isExternalOrAnchor(target)) continue;

      let path = target.split('#')[0].split('?')[0];
      if (path === '') continue;
      try {
        path = decodeURIComponent(path);
      } catch {
        errors.push(`${file}:${index + 1}: link com codificação inválida: ${target}`);
        continue;
      }

      const resolved = path.startsWith('/') ? join(root, path) : resolve(dirname(absolute), path);
      if (!resolved.startsWith(root) || !existsSync(resolved)) {
        errors.push(`${file}:${index + 1}: link relativo quebrado: ${target}`);
      }
    }
  });
}

const agentsPath = join(root, 'AGENTS.md');
if (!existsSync(agentsPath)) {
  errors.push('AGENTS.md não encontrado na raiz do repositório.');
} else {
  const size = statSync(agentsPath).size;
  if (size > MAX_AGENTS_BYTES) {
    errors.push(`AGENTS.md tem ${size} bytes (limite: ${MAX_AGENTS_BYTES}).`);
  }
}

if (errors.length > 0) {
  console.error('Verificação da documentação falhou:');
  for (const message of errors) console.error(`  - ${message}`);
  process.exit(1);
}

console.log(`Documentação OK: ${tracked.length} arquivo(s) .md verificados; AGENTS.md dentro do limite.`);
