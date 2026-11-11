import { CATEGORY_DIRECTION, type ParseContext, type ParsedNarration } from '../types';
import type { ItemResult } from './schema';

/** Self-reported model confidence is not calibrated, so it never reaches the rule tier (0.9+). */
export const LLM_CONFIDENCE_CAP = 0.85;
/** Ceiling when the answer contradicts the debit/credit column we already know. */
export const CONTRADICTION_CAP = 0.3;

function clamp01(value: number): number {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
}

function text(value: string | null): string | undefined {
  const trimmed = value?.trim().slice(0, 100);
  return trimmed ? trimmed : undefined;
}

/**
 * Turns a validated model answer into our result, then checks it against what we know for
 * certain. A "salary" on a debit is impossible whatever the model (or an injected sentence)
 * says, so it becomes "other" with low confidence instead of being trusted.
 */
export function toParsed(result: ItemResult, ctx: ParseContext): ParsedNarration {
  const implied = CATEGORY_DIRECTION[result.category];
  const contradicts =
    ctx.direction !== undefined && implied !== undefined && implied !== ctx.direction;
  const counterparty = text(result.counterparty);
  const reference = text(result.reference);
  return {
    channel: result.channel,
    direction: ctx.direction ?? result.direction,
    ...(counterparty && { counterparty }),
    ...(reference && { reference }),
    category: contradicts ? 'other' : result.category,
    confidence: Math.min(
      clamp01(result.confidence),
      contradicts ? CONTRADICTION_CAP : LLM_CONFIDENCE_CAP,
    ),
    source: 'llm',
  };
}
