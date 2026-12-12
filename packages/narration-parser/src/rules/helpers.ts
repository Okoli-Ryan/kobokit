/**
 * Appends an optional `reference` capture: the first run of 6+ digits after the pattern.
 * Do not use on patterns that end in `$`, or the optional part can never match.
 */
export function withRef(pattern: RegExp): RegExp {
  return new RegExp(`(?:${pattern.source})(?:.*?(?<reference>\\d{6,}))?`);
}

/** A month name or its common short form, for patterns like "SALARY JANUARY ...". */
export const MONTH =
  '(?:JAN(?:UARY)?|FEB(?:RUARY)?|MAR(?:CH)?|APR(?:IL)?|MAY|JUNE?|JULY?|AUG(?:UST)?|SEP(?:T(?:EMBER)?)?|OCT(?:OBER)?|NOV(?:EMBER)?|DEC(?:EMBER)?)';

/** Where a name ends in a transfer narration: a slash, a keyword, a number or the end. */
export const NAME_END = '(?= \\/| REF\\b| FOR\\b| SESSION\\b| \\d|$)';

/** A person or business name: starts with a letter, then letters, spaces and a few marks. */
export const NAME = "(?<counterparty>[A-Z][A-Z .'-]*?)";
