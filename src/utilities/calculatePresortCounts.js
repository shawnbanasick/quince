// Shared implementation; adapters preserve the two legacy result formats.
export const numericValue = (value) =>
  (typeof value === "number" || (typeof value === "string" && value.trim()))
    ? Number(value) : NaN;

export const classifyPresortValue = (value) => {
  const n = numericValue(value);
  if (!Number.isFinite(n)) throw new Error("Invalid presort classification.");
  return n > 0 ? "pos" : n < 0 ? "neg" : "neu";
};

export function calculatePresortCounts(items, classify, delimiter, { allowUnclassified = false } = {}) {
  if (!Array.isArray(items)) throw new Error("Presort results must be an array.");
  const groups = { pos: [], neu: [], neg: [] };
  const seen = new Set();
  for (const item of items) {
    const number = numericValue(item?.statementNum);
    if (!Number.isSafeInteger(number) || number < 1 || seen.has(number)) {
      throw new Error("Invalid or duplicate presort statement number.");
    }
    seen.add(number);
    const category = classify(item);
    if (category == null && allowUnclassified) continue;
    if (!Object.prototype.hasOwnProperty.call(groups, category)) {
      throw new Error("A statement is missing its presort classification.");
    }
    groups[category].push(item.statementNum);
  }
  return {
    npos: groups.pos.length, posStateNums: groups.pos.join(delimiter),
    nneu: groups.neu.length, neuStateNums: groups.neu.join(delimiter),
    nneg: groups.neg.length, negStateNums: groups.neg.join(delimiter),
  };
}
