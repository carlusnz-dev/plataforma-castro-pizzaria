#!/usr/bin/env node
// Verifica relatórios JSON do Vitest 4 (reporter `json`, formato compatível com Jest).
// Falha se qualquer teste não estiver com status "passed" (pulado, pendente, todo ou falho)
// se algum relatório não tiver ao menos um teste aprovado e se algum arquivo exigido
// via --require não tiver ao menos um teste aprovado.
//
// Uso:
//   node scripts/verify-test-report.mjs [--require <sufixo-do-arquivo>]... <relatorio.json>...

import { readFileSync } from 'node:fs';
import process from 'node:process';

function parseArgs(argv) {
  const reports = [];
  const required = [];
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--require') {
      const value = argv[i + 1];
      if (!value) throw new Error('--require exige um caminho de arquivo de teste.');
      required.push(value);
      i += 1;
    } else if (arg.startsWith('--require=')) {
      required.push(arg.slice('--require='.length));
    } else {
      reports.push(arg);
    }
  }
  return { reports, required };
}

function normalize(path) {
  return String(path).replaceAll('\\', '/');
}

function main() {
  const { reports, required } = parseArgs(process.argv.slice(2));
  if (reports.length === 0) {
    console.error('Informe ao menos um relatório JSON do Vitest.');
    return 1;
  }

  const errors = [];
  const passedByFile = new Map();
  let total = 0;

  for (const reportPath of reports) {
    let report;
    try {
      report = JSON.parse(readFileSync(reportPath, 'utf8'));
    } catch (error) {
      errors.push(`Não foi possível ler ${reportPath}: ${error.message}`);
      continue;
    }

    if (!Array.isArray(report.testResults)) {
      errors.push(`${reportPath}: formato inesperado (testResults ausente).`);
      continue;
    }

    let passedInReport = 0;

    for (const suite of report.testResults) {
      const file = normalize(suite.name ?? '<desconhecido>');
      const assertions = Array.isArray(suite.assertionResults) ? suite.assertionResults : [];

      if (suite.status !== 'passed' && assertions.length === 0) {
        errors.push(`${file}: suíte com status "${suite.status}" e sem testes executados.`);
      }

      for (const test of assertions) {
        total += 1;
        if (test.status === 'passed') {
          passedInReport += 1;
          passedByFile.set(file, (passedByFile.get(file) ?? 0) + 1);
        } else {
          errors.push(`${file}: "${test.fullName ?? test.title}" terminou com status "${test.status}".`);
        }
      }
    }

    if (passedInReport === 0) {
      errors.push(`${reportPath}: nenhum teste aprovado no relatório.`);
    }

    for (const key of ['numPendingTests', 'numTodoTests', 'numFailedTests']) {
      if (typeof report[key] === 'number' && report[key] > 0) {
        errors.push(`${reportPath}: ${key} = ${report[key]} (esperado 0).`);
      }
    }
  }

  for (const suffix of required) {
    const wanted = normalize(suffix);
    const approved = [...passedByFile.entries()]
      .filter(([file]) => file.endsWith(`/${wanted}`) || file === wanted)
      .reduce((sum, [, count]) => sum + count, 0);
    if (approved === 0) {
      errors.push(`${wanted}: nenhum teste aprovado (arquivo ausente, pulado ou sem banco de dados).`);
    }
  }

  if (errors.length > 0) {
    console.error('Verificação dos testes falhou:');
    for (const message of errors) console.error(`  - ${message}`);
    return 1;
  }

  console.log(`Verificação dos testes OK: ${total} teste(s) aprovado(s), nenhum pulado.`);
  return 0;
}

process.exit(main());
