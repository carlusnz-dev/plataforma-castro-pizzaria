import { z } from 'zod';
import { UuidSchema } from './common.js';

const name = z.string().trim().min(1).max(160);
const description = z.string().trim().min(1).max(2000).nullable();
const cents = z.number().int().min(0).max(2147483647);
const itemFields = { name, description, priceCents: cents, position: z.number().int().min(0).max(2147483647), published: z.boolean(), available: z.boolean() };
export const MenuItemSchema = z.strictObject({ id: UuidSchema, ...itemFields });
export const MenuItemCreateRequestSchema = z.strictObject(itemFields);
export const MenuItemUpdateRequestSchema = z.strictObject(itemFields).partial().refine(value => Object.values(value).some(field => field !== undefined));
export const MenuPublicationRequestSchema = z.strictObject({ published: z.boolean() });
export const PublicMenuResponseSchema = z.strictObject({ data: z.strictObject({ establishment: z.strictObject({ name, slug: z.string().trim().min(1).max(100) }), items: z.array(z.strictObject({ id: UuidSchema, name, description, priceCents: cents, available: z.boolean() })) }) });
export const MenuResponseSchema = z.strictObject({ data: z.strictObject({ published: z.boolean(), items: z.array(MenuItemSchema) }) });
export const MenuItemResponseSchema = z.strictObject({ data: MenuItemSchema });
export const MenuPublicationResponseSchema = z.strictObject({ data: z.strictObject({ published: z.boolean() }) });

export type MenuItem = z.infer<typeof MenuItemSchema>;
export type MenuItemCreateRequest = z.infer<typeof MenuItemCreateRequestSchema>;
export type MenuItemUpdateRequest = z.infer<typeof MenuItemUpdateRequestSchema>;
export type MenuPublicationRequest = z.infer<typeof MenuPublicationRequestSchema>;
export type PublicMenuResponse = z.infer<typeof PublicMenuResponseSchema>;
export type MenuResponse = z.infer<typeof MenuResponseSchema>;
export type MenuItemResponse = z.infer<typeof MenuItemResponseSchema>;
export type MenuPublicationResponse = z.infer<typeof MenuPublicationResponseSchema>;
