import { Router } from 'express';
import type { PrismaClient } from '@prisma/client';
import type { AuthService } from '../../dominio/iam/ports.js';

export interface TablesDependencies { prisma: PrismaClient; authService: AuthService; allowedOrigins: string[]; requireExplicitOrigin: boolean }
export interface TablesRouters { tables: Router; map: Router; tabs: Router }
export function createTablesRouters(deps: TablesDependencies): TablesRouters {
  void deps;
  return { tables: Router(), map: Router(), tabs: Router() };
}
