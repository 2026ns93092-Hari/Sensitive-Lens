export type RuleEntity = {
  type: "person" | "member_id" | "location";
  value: string;
  start: number;
  end: number;
};

export function findRuleEntities(text: string): RuleEntity[] {
  const entities: RuleEntity[] = [];
  const expressions: Array<{
    type: RuleEntity["type"];
    expression: RegExp;
  }> = [
    {
      type: "person",
      expression: /\bpatient\s+(?:name\s*[:=]\s*)?([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)\b/gi,
    },
    {
      type: "member_id",
      expression:
        /\bmember(?:\s+(?:id|identifier))?\s*[:=#-]?\s*([A-Z0-9][A-Z0-9-]{3,})\b/gi,
    },
    {
      type: "location",
      expression:
        /\b(?:ZIP(?:\s+code)?|postal\s+code|city|county|state)\s*[:=#-]?\s*([A-Z][A-Z-]+|\d{5}(?:-\d{4})?)\b/gi,
    },
  ];

  for (const { type, expression } of expressions) {
    for (const match of text.matchAll(expression)) {
      const value = match[1];
      const start = match.index + match[0].indexOf(value);
      entities.push({ type, value, start, end: start + value.length });
    }
  }
  return entities.sort((left, right) => left.start - right.start);
}
