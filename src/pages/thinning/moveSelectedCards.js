// ** opt 2026-12-20 */

import { cardKey, validateColumns, assertSameIds } from "./sortValidation.js";

// All cards selected in one iteration go to the same controller column.
export default function moveSelectedCards(
  newCols,
  selectedCards,
  targetCol,
  distribution,
) {
  const { capacities, ids } = validateColumns(newCols, distribution);
  const name = String(targetCol);
  if (!capacities.has(name) || !Array.isArray(selectedCards))
    throw new Error("Invalid card movement.");
  const selected = new Set(selectedCards.map((card) => cardKey(card.id)));
  if (selected.size !== selectedCards.length)
    throw new Error("Duplicate selection.");
  const moving = newCols.statementList.filter((card) =>
    selected.has(cardKey(card.id)),
  );
  if (moving.length !== selected.size)
    throw new Error("A selected statement is missing.");
  if (newCols.vCols[name].length + moving.length > capacities.get(name)) {
    throw new Error("Selected statements exceed the column capacity.");
  }
  // Preserve selection-array ordering as in the old helpers.
  const byId = new Map(moving.map((card) => [cardKey(card.id), card]));
  const moved = {
    ...newCols,
    statementList: newCols.statementList.filter(
      (card) => !selected.has(cardKey(card.id)),
    ),
    vCols: {
      ...newCols.vCols,
      [name]: [
        ...newCols.vCols[name],
        ...selectedCards.map((card) => byId.get(cardKey(card.id))),
      ],
    },
  };
  assertSameIds(ids, validateColumns(moved, distribution).ids);
  return moved;
}

// Compatibility for any older caller; the new Thinning component doesn't
// use this storage-writing API.
export function moveLegacyCards(selectedCards, storage = localStorage) {
  if (!Array.isArray(selectedCards)) throw new Error("Invalid card selection.");
  let cols = JSON.parse(storage.getItem("newCols"));
  const distribution = JSON.parse(storage.getItem("finalSortColData"));
  const groups = new Map();
  for (const card of selectedCards) {
    if (card.targetcol == null) throw new Error("Missing target column.");
    const key = String(card.targetcol);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(card);
  }
  for (const [target, cards] of groups)
    cols = moveSelectedCards(cols, cards, target, distribution);
  storage.setItem("newCols", JSON.stringify(cols));
}
