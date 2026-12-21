export type OperationalAuditAction = 'MENU_PUBLISHED' | 'MENU_UNPUBLISHED' | 'MENU_ITEM_CREATED' | 'MENU_ITEM_UPDATED' | 'TABLE_CREATED' | 'TABLE_UPDATED' | 'TAB_OPENED' | 'TAB_CLOSED';
export type OperationalAuditTarget = 'MENU' | 'MENU_ITEM' | 'TABLE' | 'TAB';
export type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };
export interface OperationalAuditInput { establishmentId: string; actorUserId: string; action: OperationalAuditAction; targetType: OperationalAuditTarget; targetId: string; changes: { [key: string]: JsonValue }; reason?: string }
