import { z } from 'zod';
import { UuidSchema } from './common.js';

const label = z.string().trim().min(1).max(80);
const cents = z.number().int().min(0).max(2147483647);
const version = z.number().int().min(0).max(2147483647);
const date = z.iso.datetime();
export const TableSchema = z.strictObject({ id: UuidSchema, label, active: z.boolean() });
export const TableCreateRequestSchema = z.strictObject({ label });
export const TableUpdateRequestSchema = z.strictObject({ label: label.optional(), active: z.boolean().optional() }).refine(value => Object.values(value).some(field => field !== undefined));
export const TablesResponseSchema = z.strictObject({ data: z.array(TableSchema) });
export const TableResponseSchema = z.strictObject({ data: TableSchema });
const openTab = z.strictObject({ id: UuidSchema, version, totalCents: cents, openedAt: date });
export const TableMapEntrySchema = z.discriminatedUnion('status', [z.strictObject({ id: UuidSchema, label, status: z.literal('FREE'), openTab: z.null() }), z.strictObject({ id: UuidSchema, label, status: z.literal('OCCUPIED'), openTab })]);
export const TableMapResponseSchema = z.strictObject({ data: z.array(TableMapEntrySchema) });
export const TabSchema = z.strictObject({ id: UuidSchema, tableId: UuidSchema, tableLabel: label, status: z.enum(['OPEN', 'CLOSED']), version, totalCents: cents, openedAt: date, closedAt: date.nullable() }).refine(tab => (tab.status === 'OPEN') === (tab.closedAt === null));
export const TabResponseSchema = z.strictObject({ data: TabSchema });
export const TabCloseRequestSchema = z.strictObject({ version });

export type Table = z.infer<typeof TableSchema>;
export type TableCreateRequest = z.infer<typeof TableCreateRequestSchema>;
export type TableUpdateRequest = z.infer<typeof TableUpdateRequestSchema>;
export type TablesResponse = z.infer<typeof TablesResponseSchema>;
export type TableResponse = z.infer<typeof TableResponseSchema>;
export type TableMapEntry = z.infer<typeof TableMapEntrySchema>;
export type TableMapResponse = z.infer<typeof TableMapResponseSchema>;
export type Tab = z.infer<typeof TabSchema>;
export type TabResponse = z.infer<typeof TabResponseSchema>;
export type TabCloseRequest = z.infer<typeof TabCloseRequestSchema>;
