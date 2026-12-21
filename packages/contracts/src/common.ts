import { z } from 'zod';

export const UuidSchema = z.uuid();

export const ApiErrorResponseSchema = z.strictObject({
  error: z.strictObject({
    code: z.string().min(1),
    message: z.string().min(1),
  }),
});

export const HealthResponseSchema = z.strictObject({
  data: z.strictObject({
    status: z.literal('ok'),
  }),
});

export type ApiErrorResponse = z.infer<typeof ApiErrorResponseSchema>;
export type HealthResponse = z.infer<typeof HealthResponseSchema>;
