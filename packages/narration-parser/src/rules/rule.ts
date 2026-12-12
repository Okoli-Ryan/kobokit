import type { MerchantKind } from '../merchants/schema';
import type { Category, Channel, Direction, ParseContext } from '../types';

export interface RuleExample {
  narration: string;
  ctx?: ParseContext;
  /** Fields the rule must extract from this narration (checked by the shared rule test). */
  expect?: { counterparty?: string; reference?: string };
}

/**
 * A rule is data: add one to a file in this folder and the engine picks it up.
 * `pattern` runs against the normalised (upper-case) narration. Named groups `counterparty`
 * and `reference` are the extracted fields.
 */
export interface Rule {
  readonly id: string;
  readonly category: Category;
  readonly channel: Channel;
  readonly pattern: RegExp;
  /** 0 to 1: how specific the pattern is. Hand-assigned, not calibrated. */
  readonly confidence: number;
  /** Fixed by the category (a salary credits). A context that disagrees rules the rule out. */
  readonly direction?: Exclude<Direction, 'unknown'>;
  /** Skip the rule unless the caller says the direction, for patterns that are ambiguous without it. */
  readonly needsDirection?: boolean;
  /** The rule applies only when a known merchant of this kind is named; it becomes the counterparty. */
  readonly merchantKind?: MerchantKind;
  readonly examples: readonly RuleExample[];
  /** Narrations this rule must NOT match; guards against patterns that are too greedy. */
  readonly nonExamples?: readonly string[];
}

/** Fails at load time, not at 2am in production, when a rule is malformed. */
export function defineRule(rule: Rule): Rule {
  if (rule.confidence < 0 || rule.confidence > 1) {
    throw new RangeError(`Rule ${rule.id}: confidence must be between 0 and 1`);
  }
  // A global or sticky regex remembers lastIndex between exec calls, so it matches every other call.
  if (rule.pattern.global || rule.pattern.sticky) {
    throw new TypeError(`Rule ${rule.id}: pattern must not use the g or y flag`);
  }
  if (rule.examples.length === 0) {
    throw new RangeError(`Rule ${rule.id}: needs at least one example`);
  }
  return rule;
}

export function assertUniqueIds(rules: readonly Rule[]): void {
  const seen = new Set<string>();
  for (const { id } of rules) {
    if (seen.has(id)) throw new Error(`Duplicate rule id: ${id}`);
    seen.add(id);
  }
}
