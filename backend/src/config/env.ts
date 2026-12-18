import { z } from 'zod';

const hostSchema = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9.:-]+$/, 'HOST deve conter um endereço IP ou hostname válido.')
    .default('127.0.0.1'),
);

const portSchema = z.preprocess(
  (value) => {
    if (value === undefined) return undefined;
    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (trimmed === '') return undefined;
      if (!/^\d+$/.test(trimmed)) return Number.NaN;
      return Number(trimmed);
    }
    return value;
  },
  z
    .number({ message: 'PORT deve ser um número inteiro entre 1 e 65535.' })
    .int('PORT deve ser um número inteiro entre 1 e 65535.')
    .min(1, 'PORT deve estar entre 1 e 65535.')
    .max(65535, 'PORT deve estar entre 1 e 65535.')
    .default(3000),
);

const envSchema = z.object({
  HOST: hostSchema,
  PORT: portSchema,
});

export interface ServerConfig {
  readonly host: string;
  readonly port: number;
}

export function parseServerConfig(rawEnv: NodeJS.ProcessEnv = process.env): ServerConfig {
  const parsed = envSchema.safeParse({
    HOST: rawEnv.HOST,
    PORT: rawEnv.PORT,
  });

  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Configuração de ambiente inválida: ${issues}`);
  }

  return {
    host: parsed.data.HOST,
    port: parsed.data.PORT,
  };
}
