// ** opt 2026-12-20 */

// Validate the existing KADE column format without changing card metadata.
export const cardKey = (id) => {
  if (
    (typeof id !== "string" && typeof id !== "number") ||
    String(id).trim() === "" ||
    (typeof id === "number" && !Number.isFinite(id))
  ) {
    throw new Error("Invalid statement ID.");
  }
  // Numeric IDs and their string equivalents must not represent two cards.
  return String(id);
};

export const categoryOf = (card) => {
  const flags = ["pinkChecked", "yellowChecked", "greenChecked"].filter(
    (flag) => card?.[flag] === true,
  );
  if (flags.length !== 1)
    throw new Error("A statement must have exactly one presort category.");
  return flags[0];
};

export function validateColumns(cols, distribution) {
  if (
    !cols ||
    !Array.isArray(cols.statementList) ||
    !cols.vCols ||
    typeof cols.vCols !== "object" ||
    Array.isArray(cols.vCols) ||
    !Array.isArray(distribution) ||
    distribution.length === 0
  ) {
    throw new Error("Invalid Q-sort columns or distribution.");
  }
  const capacities = new Map();
  for (const entry of distribution) {
    if (
      !Array.isArray(entry) ||
      entry.length < 2 ||
      entry[0] == null ||
      typeof entry[1] === "boolean" ||
      entry[1] == null ||
      String(entry[1]).trim() === ""
    ) {
      throw new Error("Invalid column definition.");
    }
    const name = String(entry[0]);
    const capacity = Number(entry[1]);
    if (
      capacities.has(name) ||
      !Number.isSafeInteger(capacity) ||
      capacity < 0 ||
      !Object.prototype.hasOwnProperty.call(cols.vCols, name) ||
      !Array.isArray(cols.vCols[name])
    )
      throw new Error("Invalid or duplicate column: " + name);
    capacities.set(name, capacity);
    if (cols.vCols[name].length > capacity)
      throw new Error("Column is over capacity: " + name);
  }
  const ids = new Set();
  const track = (card) => {
    const id = cardKey(card?.id);
    if (ids.has(id)) throw new Error("Duplicate statement: " + id);
    categoryOf(card);
    ids.add(id);
  };
  cols.statementList.forEach(track);
  for (const [name, cards] of Object.entries(cols.vCols)) {
    if (!Array.isArray(cards)) throw new Error("Invalid column: " + name);
    if (!capacities.has(name) && cards.length)
      throw new Error("Unknown populated column: " + name);
    cards.forEach(track);
  }
  if (ids.size > [...capacities.values()].reduce((sum, n) => sum + n, 0)) {
    throw new Error("The sort distribution has insufficient capacity.");
  }
  return { capacities, ids };
}

export function assertSameIds(before, after) {
  if (before.size !== after.size || [...before].some((id) => !after.has(id))) {
    throw new Error("Statement count or identity changed.");
  }
}
