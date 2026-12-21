import { createApp } from './app.js';
import { parseServerConfig } from './config/env.js';
import { createPrismaClient } from './infrastructure/database/prisma.js';
import { createAuthService } from './infrastructure/iam/service.js';
import { InMemoryLoginRateLimiter } from './infrastructure/iam/rate-limiter.js';
import { createMenuRouters } from './modules/menu/router.js';
import { createTablesRouters } from './modules/tables/router.js';

const config = parseServerConfig();
const prisma = createPrismaClient(config.databaseUrl);
const authService = createAuthService({ prisma, jwtSecret: config.jwtAccessSecret, rateLimiter: new InMemoryLoginRateLimiter() });
const moduleContext = { prisma, authService, allowedOrigins: config.allowedOrigins, requireExplicitOrigin: config.nodeEnv === 'production' };
const app = createApp({ authService, allowedOrigins: config.allowedOrigins, csrfSecret: config.csrfSecret, cookieSecure: config.cookieSecure, requireExplicitOrigin: moduleContext.requireExplicitOrigin, menu: createMenuRouters(moduleContext), tables: createTablesRouters(moduleContext) });

const server = app.listen(config.port, config.host, () => {
  console.info(`API Castro Pizzaria em execução em http://${config.host}:${config.port}`);
});

function shutdown(signal: string): void {
  console.info(`Encerrando API Castro Pizzaria (${signal})...`);
  server.close(() => {
    void prisma.$disconnect().then(() => process.exit(0), () => process.exit(1));
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
