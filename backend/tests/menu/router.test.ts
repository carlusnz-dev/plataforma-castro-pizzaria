import express from 'express';
import type { PrismaClient } from '@prisma/client';
import request from 'supertest';
import { it } from 'vitest';
import type { AuthService } from '../../src/dominio/iam/ports.js';
import { createMenuRouters } from '../../src/modules/menu/router.js';

it('retorna 404 nas rotas reservadas do menu enquanto o módulo está vazio', async () => {
  const routers = createMenuRouters({ prisma: {} as PrismaClient, authService: {} as AuthService, allowedOrigins: [], requireExplicitOrigin: false });
  const app = express(); app.use('/api/menu', routers.internal); app.use('/api/public/menus', routers.public);
  await request(app).get('/api/menu').expect(404);
  await request(app).get('/api/public/menus/loja').expect(404);
});
