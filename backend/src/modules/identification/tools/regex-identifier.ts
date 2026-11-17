export type RegexCandidate = {
  value: string;
  start: number;
  end: number;
};

function findMatches(text: string, expression: RegExp): RegexCandidate[] {
  return Array.from(text.matchAll(expression), (match) => ({
    value: match[1],
    start: match.index + match[0].indexOf(match[1]),
    end: match.index + match[0].indexOf(match[1]) + match[1].length,
  }));
}

export function findDateCandidates(text: string): RegexCandidate[] {
  return findMatches(
    text,
    /\b((?:(?:0?[1-9]|1[0-2])[/-](?:0?[1-9]|[12]\d|3[01])[/-](?:19|20)\d{2})|(?:(?:19|20)\d{2}-\d{2}-\d{2}))\b/g,
  );
}

export function findProcedureCodeCandidates(text: string): RegexCandidate[] {
  return findMatches(text, /\b(?:CPT|HCPCS)(?:\s+code)?\s*(?:[:#-]\s*)?(\d{5})\b/gi);
}
