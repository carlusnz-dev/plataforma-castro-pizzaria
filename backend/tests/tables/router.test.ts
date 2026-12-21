import express from 'express';
import type { PrismaClient } from '@prisma/client';
import request from 'supertest';
import { it } from 'vitest';
import type { AuthService } from '../../src/dominio/iam/ports.js';
import { createTablesRouters } from '../../src/modules/tables/router.js';

it('retorna 404 nas rotas reservadas de mesas enquanto o módulo está vazio', async () => {
  const routers = createTablesRouters({ prisma: {} as PrismaClient, authService: {} as AuthService, allowedOrigins: [], requireExplicitOrigin: false });
  const app = express(); app.use('/api/tables', routers.tables); app.use('/api/table-map', routers.map); app.use('/api/tabs', routers.tabs);
  for (const path of ['/api/tables', '/api/table-map', '/api/tabs/id']) await request(app).get(path).expect(404);
});
