import { patternOptions, type PatternId } from "../../services/specification-api";

export function PatternSelector({
  selectedPatterns,
  onToggle,
}: {
  selectedPatterns: PatternId[];
  onToggle: (patternId: PatternId) => void;
}) {
  return (
    <fieldset>
      <legend>Patterns and demo volume</legend>
      {patternOptions.map((pattern) => (
        <label className="pattern-option" key={pattern.id}>
          <input
            checked={selectedPatterns.includes(pattern.id)}
            onChange={() => onToggle(pattern.id)}
            type="checkbox"
          />
          <span>
            {pattern.id} · {pattern.name} ({pattern.volume} records)
          </span>
        </label>
      ))}
    </fieldset>
  );
}
