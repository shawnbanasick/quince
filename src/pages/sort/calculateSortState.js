import { getColumnOverloadState } from "./sortGridHelpers.js";

// Derive results from the actual grid, never from incremental drag events.
const calculateSortState = (
  columnStatements,
  mapObj,
  totalStatements,
  configObj,
  results,
) => {
  const { qSortHeaders, qSortHeaderNumbers, qSortPattern } = mapObj;
  const { allowUnforcedSorts, warnOverloadedColumn } = configObj;
  const sortGridResults = {};
  const expectedTotal = Number.isInteger(totalStatements) && totalStatements > 0 ? totalStatements : 0;
  const knownColumns = new Set(qSortHeaders.map((header) => `column${header}`));
  const hasUnexpectedCards = Object.entries(columnStatements.vCols).some(
    ([id, cards]) => !knownColumns.has(id) && cards.length > 0,
  );
  const columnLengths = [];

  qSortHeaders.forEach((header, index) => {
    const cards = columnStatements.vCols[`column${header}`] ?? [];
    const raw = qSortHeaderNumbers[index];
    const sortValue = raw == null || raw === "" ? NaN : Number(raw);
    columnLengths.push(cards.length);
    cards.forEach((card) => {
      sortGridResults[card.id] = sortValue;
    });
  });

  const { overloadedColumns, numSortedStatements } = getColumnOverloadState(
    columnLengths, qSortPattern, qSortHeaderNumbers,
  );
  const values = Array.from(
    { length: expectedTotal },
    (_, index) => sortGridResults[`s${index + 1}`],
  );

  const allCardsPlaced =
    expectedTotal > 0 &&
    !hasUnexpectedCards &&
    columnStatements.statementList.length === 0 &&
    numSortedStatements === expectedTotal &&
    Object.keys(sortGridResults).length === expectedTotal &&
    values.every(Number.isFinite);

  const matchesPattern =
    columnLengths.length === qSortPattern.length &&
    columnLengths.every((length, index) => length === Number(qSortPattern[index]));

  // Preserve the original default: only explicit false enforces the pattern.
  // Both true and false work independently of warnOverloadedColumn.
  const requiresPattern = allowUnforcedSorts === false;
  const sortCompleted = allCardsPlaced && (!requiresPattern || matchesPattern);
  const progress = expectedTotal > 0
    ? numSortedStatements / expectedTotal * 30
    : 0;

  return {
    sortGridResults,
    results: { ...results, sort: allCardsPlaced ? values.join("|") : "" },
    isSortingFinished: allCardsPlaced,
    sortCompleted,
    isSortingCards: !sortCompleted,
    numSortedStatements,
    overloadedColumns,
    // Preserve the legacy final value of move.js for consumers of this flag.
    hasOverloadedColumn: requiresPattern && !matchesPattern,
    overloadedColumn: warnOverloadedColumn && overloadedColumns.length
      ? overloadedColumns[overloadedColumns.length - 1]
      : "",
    progressScoreAdditionalSort: Math.max(0, Math.min(30, progress)).toFixed(0),
  };
};

export default calculateSortState;
