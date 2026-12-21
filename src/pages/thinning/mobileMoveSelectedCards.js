// ** opt. 2024-12-21 **
// Pure, shared movement function. Existing two-argument callers remain supported;
// mobile thinning supplies the distribution and expected target explicitly.
export default function mobileMoveSelectedCards(selected, cols, distribution, expectedTarget) {
  if (
    !Array.isArray(selected) ||
    !Array.isArray(cols?.statementList) ||
    !cols.vCols ||
    typeof cols.vCols !== "object"
  ) {
    throw new Error("Invalid thinning data.");
  }
  const idOf = (card) => {
    if (card?.id == null || String(card.id).trim() === "") throw new Error("Missing statement ID.");
    return String(card.id);
  };
  const ids = new Set();
  const check = (card) => {
    const id = idOf(card);
    if (ids.has(id)) throw new Error("Duplicate statement ID: " + id);
    ids.add(id);
  };
  cols.statementList.forEach(check);
  Object.values(cols.vCols).forEach((column) => {
    if (!Array.isArray(column)) throw new Error("Invalid sort column.");
    column.forEach(check);
  });
  const available = new Map(cols.statementList.map((card) => [idOf(card), card]));
  const capacities =
    distribution == null
      ? null
      : new Map(
          distribution.map(([name, count]) => {
            if (!Number.isInteger(Number(count)) || Number(count) < 0) throw new Error("Invalid column capacity.");
            return [String(name), Number(count)];
          }),
        );
  if (capacities && capacities.size !== distribution.length) throw new Error("Duplicate column in distribution.");
  const moved = new Set();
  const vCols = Array.isArray(cols.vCols)
    ? cols.vCols.map((c) => [...c])
    : Object.fromEntries(Object.entries(cols.vCols).map(([key, cards]) => [key, [...cards]]));
  if (expectedTarget != null) {
    const target = String(expectedTarget);
    if (!Object.prototype.hasOwnProperty.call(vCols, target) || (capacities && !capacities.has(target)))
      throw new Error("Invalid target column: " + target);
    if (capacities && vCols[target].length + selected.length > capacities.get(target))
      throw new Error("Target column capacity exceeded.");
  }
  for (const card of selected) {
    const id = idOf(card);
    const target = String(expectedTarget ?? card.targetcol);
    if (moved.has(id) || !available.has(id)) throw new Error("Selected statement is missing or duplicated: " + id);
    if (expectedTarget != null && card.targetcol != null && String(card.targetcol) !== target)
      throw new Error("Incorrect target column.");
    if (!Object.prototype.hasOwnProperty.call(vCols, target) || !Array.isArray(vCols[target]))
      throw new Error("Invalid target column: " + target);
    if (capacities && (!capacities.has(target) || vCols[target].length >= capacities.get(target)))
      throw new Error("Target column is full or missing.");
    vCols[target].push(available.get(id));
    moved.add(id);
  }
  return { ...cols, vCols, statementList: cols.statementList.filter((card) => !moved.has(idOf(card))) };
}
