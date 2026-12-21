import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { MenuItemCreateRequestSchema, MenuItemUpdateRequestSchema, MenuPublicationRequestSchema, PublicMenuResponseSchema, TableCreateRequestSchema, TableUpdateRequestSchema, TableMapEntrySchema, TabCloseRequestSchema, TabSchema } from '@castro-pizzaria/contracts';
describe('contratos operacionais', () => {
  it('valida dados e impede campos internos nos corpos', () => {
    expect(MenuItemCreateRequestSchema.parse({ name: ' Pizza ', description: null, priceCents: 100, position: 0, published: false, available: true }).name).toBe('Pizza');
    expect(MenuItemCreateRequestSchema.safeParse({ name: 'P', description: null, priceCents: 2147483648, position: 0, published: true, available: true }).success).toBe(false);
    expect(MenuItemUpdateRequestSchema.safeParse({}).success).toBe(false);
    expect(MenuItemUpdateRequestSchema.safeParse({ name: undefined }).success).toBe(false);
    expect(MenuItemUpdateRequestSchema.safeParse({ description: null }).success).toBe(true);
    expect(MenuItemUpdateRequestSchema.safeParse({ id: randomUUID() }).success).toBe(false);
    expect(MenuPublicationRequestSchema.safeParse({ published: true, establishmentId: randomUUID() }).success).toBe(false);
    expect(TableCreateRequestSchema.parse({ label: ' 1 ' }).label).toBe('1');
    expect(TableUpdateRequestSchema.safeParse({}).success).toBe(false);
    expect(TableUpdateRequestSchema.safeParse({ active: undefined }).success).toBe(false);
    expect(TableUpdateRequestSchema.safeParse({ active: false }).success).toBe(true);
    expect(TableUpdateRequestSchema.safeParse({ active: true, id: randomUUID() }).success).toBe(false);
    expect(TabCloseRequestSchema.safeParse({ version: -1 }).success).toBe(false);
  });
  it('verifica resposta pública estrita e coerência do mapa e comanda', () => {
    const id = randomUUID(); const openedAt = new Date().toISOString();
    expect(PublicMenuResponseSchema.safeParse({ data: { establishment: { name: 'Loja', slug: 'loja', id }, items: [] } }).success).toBe(false);
    expect(TableMapEntrySchema.safeParse({ id, label: '1', status: 'FREE', openTab: { id, version: 1, totalCents: 0, openedAt } }).success).toBe(false);
    expect(TableMapEntrySchema.safeParse({ id, label: '1', status: 'OCCUPIED', openTab: null }).success).toBe(false);
    expect(TabSchema.safeParse({ id, tableId: id, tableLabel: '1', status: 'CLOSED', version: 1, totalCents: 0, openedAt, closedAt: null }).success).toBe(false);
  });
});
