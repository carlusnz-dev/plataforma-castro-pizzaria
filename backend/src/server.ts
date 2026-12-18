import { createApp } from './app.js';
import { parseServerConfig } from './config/env.js';

const config = parseServerConfig();
const app = createApp();

const server = app.listen(config.port, config.host, () => {
  console.info(`API Castro Pizzaria em execução em http://${config.host}:${config.port}`);
});

function shutdown(signal: string): void {
  console.info(`Encerrando API Castro Pizzaria (${signal})...`);
  server.close(() => {
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
