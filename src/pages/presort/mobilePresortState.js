// ** opt 2024-06-19 */

import mobileCardColor from "./mobileCardColor.js";

// Preserve the existing localStorage contract, including the keys read by thinning.
export function readJSON(storage, key, fallback) {
  const raw = storage.getItem(key);
  return raw === null ? fallback : JSON.parse(raw);
}

const validId = (item) =>
  item && typeof item.id === "string" && item.id.length > 0;
const validValue = (value) => [-2, 0, 2].includes(value);
const unique = (items) =>
  new Set(items.map((item) => item.id)).size === items.length;

export function loadPresort(storage, mapObj) {
  const source = readJSON(storage, "presortArray", null);
  const results = readJSON(storage, "m_PresortResults", []);
  if (
    !Array.isArray(source) ||
    !source.length ||
    !source.every(validId) ||
    !unique(source)
  ) {
    throw new Error("The presort statement list is missing or invalid.");
  }
  if (
    !Array.isArray(results) ||
    !unique(results) ||
    !results.every(
      (item) =>
        validId(item) &&
        item.psValue !== null &&
        item.psValue !== "" &&
        validValue(Number(item.psValue)),
    )
  ) {
    throw new Error("The saved presort results are invalid.");
  }
  const sourceIds = new Set(source.map((item) => item.id));
  if (!results.every((item) => sourceIds.has(item.id)))
    throw new Error("Saved statements do not belong to this presort.");
  const completedIds = new Set(results.map((item) => item.id));
  // Recover a missing queue from the original randomized order and saved assignments.
  const remaining = readJSON(
    storage,
    "presortArray2",
    source.filter((item) => !completedIds.has(item.id)),
  );
  if (
    !Array.isArray(remaining) ||
    !unique(remaining) ||
    !remaining.every(
      (item) =>
        validId(item) && sourceIds.has(item.id) && !completedIds.has(item.id),
    ) ||
    remaining.length + results.length !== source.length
  ) {
    throw new Error(
      "Saved presort assignments and remaining statements do not match.",
    );
  }
  const display = readJSON(storage, "m_PresortDisplayStatements", {
    display: true,
  });
  const hidden = display?.display === false || display?.display === "false";
  const complete = remaining.length === 0 && results.length === source.length;
  const finalized = complete && storage.getItem("m_PresortFinished") === "true";
  return {
    remaining,
    results: sortResults(
      results.map((item) => assign(item, Number(item.psValue), mapObj)),
    ),
    total: source.length,
    hidden,
    finalized,
  };
}

export function assign(item, value, mapObj) {
  if (!validValue(value)) throw new Error("Invalid presort assignment.");
  return {
    ...item,
    psValue: value,
    color: mobileCardColor(value, mapObj),
    pinkChecked: value < 0,
    yellowChecked: value === 0,
    greenChecked: value > 0,
  };
}

export function sortResults(results) {
  return [...results].sort(
    (a, b) =>
      b.psValue - a.psValue ||
      a.id.localeCompare(b.id, undefined, { numeric: true }),
  );
}

export function nextAssignment(state, value, mapObj) {
  if (state.hidden || !state.remaining.length) return null;
  const [current, ...remaining] = state.remaining;
  return {
    ...state,
    remaining,
    results: sortResults([...state.results, assign(current, value, mapObj)]),
  };
}

export function redoAssignment(state, id, value, mapObj) {
  if (state.hidden || !state.results.some((item) => item.id === id))
    return null;
  return {
    ...state,
    results: sortResults(
      state.results.map((item) =>
        item.id === id ? assign(item, value, mapObj) : item,
      ),
    ),
  };
}

// Prepare all derived data before writing. Roll back ordinary synchronous storage
// failures where possible. localStorage does not provide a crash-atomic transaction.
export function persistPresort(storage, next, calculateController) {
  if (
    next.hidden ||
    next.total < 1 ||
    next.remaining.length + next.results.length !== next.total
  ) {
    throw new Error("Invalid presort state.");
  }
  const selectedPosItems = next.results.filter((item) => item.psValue > 0);
  const selectedNegItems = next.results.filter((item) => item.psValue < 0);
  const complete = next.remaining.length === 0;
  const entries = {
    presortArray2: next.remaining,
    m_PresortStatementCount: next.results.length,
    m_PresortResults: next.results,
    selectedPosItems,
    selectedNegItems,
  };
  if (complete) {
    const right = readJSON(storage, "sortRightArrays", null);
    const left = readJSON(storage, "sortLeftArrays", null);
    const newCols = readJSON(storage, "newCols", null);
    if (
      !Array.isArray(right) ||
      !Array.isArray(left) ||
      !newCols ||
      !Array.isArray(newCols.statementList)
    ) {
      throw new Error("The sorting grid is missing or invalid.");
    }
    const controller = calculateController(
      selectedPosItems.length,
      selectedNegItems.length,
      right,
      left,
    );
    if (!Array.isArray(controller))
      throw new Error("Could not calculate the thinning controller.");
    entries.thinDisplayControllerArray = controller;
    entries.newCols = { ...newCols, statementList: next.results };
  }
  entries.m_PresortFinished = complete;
  const writes = Object.entries(entries).map(([key, value]) => [
    key,
    JSON.stringify(value),
  ]);
  const previous = writes.map(([key]) => [key, storage.getItem(key)]);
  const written = [];
  try {
    for (const [key, value] of writes) {
      storage.setItem(key, value);
      written.push(key);
    }
  } catch (error) {
    for (const key of written.reverse()) {
      const old = previous.find(([name]) => name === key)[1];
      try {
        if (old === null) storage.removeItem(key);
        else storage.setItem(key, old);
      } catch (rollbackError) {
        console.error("Presort rollback failed", rollbackError);
      }
    }
    throw error;
  }
  return { ...next, finalized: complete };
}
