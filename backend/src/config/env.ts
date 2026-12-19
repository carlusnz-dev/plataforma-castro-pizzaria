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
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_URL: z.string().trim().min(1),
  JWT_ACCESS_SECRET: z.string().refine(value => Buffer.byteLength(value, 'utf8') >= 32, 'Deve ter pelo menos 32 bytes.'),
  CSRF_SECRET: z.string().refine(value => Buffer.byteLength(value, 'utf8') >= 32, 'Deve ter pelo menos 32 bytes.'),
  APP_ORIGIN: z.string().optional(),
  COOKIE_SECURE: z.enum(['true', 'false']).optional(),
});

export interface ServerConfig {
  readonly host: string;
  readonly port: number;
  readonly nodeEnv: 'development' | 'test' | 'production';
  readonly databaseUrl: string;
  readonly jwtAccessSecret: string;
  readonly csrfSecret: string;
  readonly allowedOrigins: string[];
  readonly cookieSecure: boolean;
}

export function parseServerConfig(rawEnv: NodeJS.ProcessEnv = process.env): ServerConfig {
  const parsed = envSchema.safeParse({
    HOST: rawEnv.HOST,
    PORT: rawEnv.PORT,
    NODE_ENV: rawEnv.NODE_ENV,
    DATABASE_URL: rawEnv.DATABASE_URL,
    JWT_ACCESS_SECRET: rawEnv.JWT_ACCESS_SECRET,
    CSRF_SECRET: rawEnv.CSRF_SECRET,
    APP_ORIGIN: rawEnv.APP_ORIGIN,
    COOKIE_SECURE: rawEnv.COOKIE_SECURE,
  });

  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Configuração de ambiente inválida: ${issues}`);
  }

  const production = parsed.data.NODE_ENV === 'production';
  const originInput = parsed.data.APP_ORIGIN ?? (production ? '' : 'http://127.0.0.1:5173');
  const allowedOrigins = originInput.split(',').map(value => value.trim());
  for (const origin of allowedOrigins) {
    try {
      const url = new URL(origin);
      if (!['http:', 'https:'].includes(url.protocol) || (production && url.protocol !== 'https:') || url.username || url.password || url.pathname !== '/' || url.search || url.hash || url.origin !== origin) throw new Error();
    } catch { throw new Error('Configuração de ambiente inválida: APP_ORIGIN.'); }
  }
  const cookieSecure = parsed.data.COOKIE_SECURE === undefined ? production : parsed.data.COOKIE_SECURE === 'true';
  if (production && !cookieSecure) throw new Error('Configuração de ambiente inválida: COOKIE_SECURE.');
  return {
    host: parsed.data.HOST,
    port: parsed.data.PORT,
    nodeEnv: parsed.data.NODE_ENV,
    databaseUrl: parsed.data.DATABASE_URL,
    jwtAccessSecret: parsed.data.JWT_ACCESS_SECRET,
    csrfSecret: parsed.data.CSRF_SECRET,
    allowedOrigins,
    cookieSecure,
  };
}
