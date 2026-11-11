import type { MerchantIndex } from './merchants';
import type { Rule } from './rules/rule';
import type { ParseContext } from './types';

export interface RuleMatch {
  rule: Rule;
  counterparty?: string;
  reference?: string;
}

function clean(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

function contradicts(rule: Rule, ctx: ParseContext): boolean {
  if (rule.needsDirection && ctx.direction === undefined) return true;
  return (
    rule.direction !== undefined && ctx.direction !== undefined && rule.direction !== ctx.direction
  );
}

/**
 * Highest confidence wins; on a tie the earlier rule in the registry wins, so order is the
 * tie-break and stays deterministic. `text` must already be normalised.
 */
export function matchRules(
  rules: readonly Rule[],
  text: string,
  ctx: ParseContext = {},
  merchants?: MerchantIndex,
): RuleMatch | undefined {
  let best: RuleMatch | undefined;
  for (const rule of rules) {
    if (contradicts(rule, ctx)) continue;
    if (best && rule.confidence <= best.rule.confidence) continue;
    best = tryRule(rule, text, merchants) ?? best;
  }
  return best;
}

/** A merchant-gated rule passes only when a merchant of its kind is named in the text. */
function gate(
  rule: Rule,
  text: string,
  merchants?: MerchantIndex,
): { pass: boolean; name?: string } {
  if (!rule.merchantKind) return { pass: true };
  const merchant = merchants?.find(text, rule.merchantKind);
  return { pass: merchant !== undefined, name: merchant?.name };
}

function tryRule(rule: Rule, text: string, merchants?: MerchantIndex): RuleMatch | undefined {
  const found = rule.pattern.exec(text);
  if (!found) return undefined;
  const merchant = gate(rule, text, merchants);
  if (!merchant.pass) return undefined;
  return {
    rule,
    counterparty: clean(found.groups?.['counterparty']) ?? merchant.name,
    reference: clean(found.groups?.['reference']),
  };
}
