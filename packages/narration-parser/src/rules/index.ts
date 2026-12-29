import { airtimeDataRules } from './airtime-data';
import { atmRules } from './atm';
import { bankChargeRules } from './bank-charge';
import { bettingRules } from './betting';
import { billRules } from './bill';
import { loanRules } from './loans';
import { posRules } from './pos';
import { reversalRules } from './reversal';
import { assertUniqueIds, type Rule } from './rule';
import { salaryRules } from './salary';
import { transferInRules, transferOutRules } from './transfers';

/**
 * Registry order is the tie-break when two rules have equal confidence, so keep the more
 * specific rule files first. To add a rule: put it in the matching file, or add a new file here.
 */
export const RULES: readonly Rule[] = [
  ...reversalRules,
  ...salaryRules,
  ...loanRules,
  ...bankChargeRules,
  ...atmRules,
  ...posRules,
  ...airtimeDataRules,
  ...billRules,
  ...bettingRules,
  ...transferInRules,
  ...transferOutRules,
];

assertUniqueIds(RULES);
