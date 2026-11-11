import { z } from 'zod';

export const MERCHANT_KINDS = ['lender', 'betting', 'utility', 'telco', 'bank'] as const;
export type MerchantKind = (typeof MERCHANT_KINDS)[number];

/** `note` is required so every entry records how it was identified; an empty one is rejected. */
export const merchantSchema = z.object({
  name: z.string().min(1),
  kind: z.enum(MERCHANT_KINDS),
  aliases: z.array(z.string().min(1)).min(1),
  verified: z.boolean(),
  note: z.string().min(10),
});
export type Merchant = z.infer<typeof merchantSchema>;

export const merchantFileSchema = z.object({
  todo: z.string().optional(),
  merchants: z.array(merchantSchema),
});

export function parseMerchants(data: unknown): Merchant[] {
  return merchantFileSchema.parse(data).merchants;
}
