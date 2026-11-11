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
): RuleMatch | undefined {
  let best: RuleMatch | undefined;
  for (const rule of rules) {
    if (contradicts(rule, ctx)) continue;
    if (best && rule.confidence <= best.rule.confidence) continue;
    best = tryRule(rule, text) ?? best;
  }
  return best;
}

function tryRule(rule: Rule, text: string): RuleMatch | undefined {
  const found = rule.pattern.exec(text);
  if (!found) return undefined;
  return {
    rule,
    counterparty: clean(found.groups?.['counterparty']),
    reference: clean(found.groups?.['reference']),
  };
}
