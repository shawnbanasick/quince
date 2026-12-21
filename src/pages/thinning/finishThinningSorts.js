// ** opt 2026-12-20 */

import {
  validateColumns,
  categoryOf,
  assertSameIds,
} from "./sortValidation.js";

// Fisher-Yates, with injectable randomness for deterministic unit tests.
function shuffle(items, random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export default function finishThinningSorts(
  newCols,
  finalSortColData,
  random = Math.random,
) {
  const { capacities, ids } = validateColumns(newCols, finalSortColData);
  const vCols = Object.fromEntries(
    Object.entries(newCols.vCols).map(([key, cards]) => [key, [...cards]]),
  );
  const groups = { pinkChecked: [], yellowChecked: [], greenChecked: [] };
  shuffle(newCols.statementList, random).forEach((card) =>
    groups[categoryOf(card)].push(card),
  );

  // Preserve the original column ordering, category ordering and insertion
  // rules: pink/green at the front, yellow at the end.
  for (const category of Object.keys(groups)) {
    const remaining = groups[category];
    for (const [name, capacity] of capacities) {
      while (remaining.length && vCols[name].length < capacity) {
        const card = remaining.pop();
        if (category === "yellowChecked") vCols[name].push(card);
        else vCols[name].unshift(card);
      }
      if (!remaining.length) break;
    }
    if (remaining.length)
      throw new Error("Not enough space to place every statement.");
  }

  const completed = { ...newCols, statementList: [], vCols };
  const after = validateColumns(completed, finalSortColData);
  assertSameIds(ids, after.ids);
  for (const [name, capacity] of capacities) {
    if (vCols[name].length !== capacity) throw new Error("Incomplete final sort column: " + name);
  }
  return completed;
}
