import { z } from 'zod';
import { CATEGORIES, CHANNELS } from '../types';

/**
 * Shaped for strict structured output: every field is required and "no value" is `null`
 * (optional fields are not allowed in strict mode). `id` is the item's position in the batch.
 * Number bounds are left out on purpose (some providers reject them); we clamp in code.
 */
export const itemResultSchema = z.object({
  id: z.number().int(),
  category: z.enum(CATEGORIES),
  channel: z.enum(CHANNELS),
  direction: z.enum(['debit', 'credit', 'unknown']),
  counterparty: z.string().nullable(),
  reference: z.string().nullable(),
  confidence: z.number(),
});
export type ItemResult = z.infer<typeof itemResultSchema>;

export const batchResponseSchema = z.object({ results: z.array(itemResultSchema) });
export type BatchResponse = z.infer<typeof batchResponseSchema>;

export const batchJsonSchema: Record<string, unknown> = z.toJSONSchema(batchResponseSchema);
