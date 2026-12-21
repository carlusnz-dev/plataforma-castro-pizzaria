import { Router } from 'express';
import type { PrismaClient } from '@prisma/client';
import type { AuthService } from '../../dominio/iam/ports.js';

export interface MenuDependencies { prisma: PrismaClient; authService: AuthService; allowedOrigins: string[]; requireExplicitOrigin: boolean }
export interface MenuRouters { internal: Router; public: Router }
export function createMenuRouters(deps: MenuDependencies): MenuRouters {
  void deps;
  return { internal: Router(), public: Router() };
}
