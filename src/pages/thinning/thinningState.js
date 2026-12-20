// ** opt 2026-12-20 */

import finishThinningSorts from "./finishThinningSorts.js";
import moveSelectedCards from "./moveSelectedCards.js";
import {
  cardKey,
  categoryOf,
  validateColumns,
  assertSameIds,
} from "./sortValidation.js";

export const CHECKPOINT_KEY = "kadeThinningStateV1";
const json = JSON.stringify;
const read = (storage, key) => {
  const raw = storage.getItem(key);
  if (raw === null) throw new Error("Missing stored thinning data: " + key);
  return JSON.parse(raw);
};
const identity = (storage) => storage.getItem("sessionId");
const sideKey = (side) => (side === "right" ? "pos" : "neg");

function validatePool(pool, cols, category) {
  if (!Array.isArray(pool)) throw new Error("Invalid selection pool.");
  const expected = new Set(
    cols.statementList
      .filter((card) => categoryOf(card) === category)
      .map((card) => cardKey(card.id)),
  );
  const actual = new Set(pool.map((card) => cardKey(card.id)));
  if (actual.size !== pool.length)
    throw new Error("Duplicate cards in selection pool.");
  assertSameIds(expected, actual);
}

export function validateState(state) {
  if (
    !state ||
    !Array.isArray(state.steps) ||
    !["active", "complete"].includes(state.status)
  )
    throw new Error("Invalid saved thinning state.");
  const { capacities, ids } = validateColumns(state.cols, state.distribution);
  validatePool(state.pos, state.cols, "greenChecked");
  validatePool(state.neg, state.cols, "pinkChecked");
  const remaining = { right: state.pos.length, left: state.neg.length };
  const targets = new Set();
  for (const step of state.steps) {
    const target = String(step?.targetCol);
    if (
      !step ||
      !["right", "left"].includes(step.side) ||
      !Number.isSafeInteger(step.maxNum) ||
      step.maxNum <= 0 ||
      !Number.isSafeInteger(step.iteration) ||
      step.iteration <= 0 ||
      !capacities.has(target) ||
      targets.has(target) ||
      state.cols.vCols[target].length + step.maxNum > capacities.get(target) ||
      step.maxNum > remaining[step.side]
    )
      throw new Error("Invalid thinning step or insufficient cards.");
    targets.add(target);
    remaining[step.side] -= step.maxNum;
  }
  if (state.status === "complete") {
    if (state.steps.length)
      throw new Error("Completed thinning has pending steps.");
    const completed = validateColumns(state.finalCols, state.distribution);
    if (state.finalCols.statementList.length)
      throw new Error("Incomplete final sort.");
    assertSameIds(ids, completed.ids);
  }
  return state;
}

function loadPool(storage, key, selectedKey, cols, category) {
  const pool = read(storage, key);
  validatePool(pool, cols, category);
  let selected = [];
  try {
    const candidate = JSON.parse(storage.getItem(selectedKey));
    if (Array.isArray(candidate)) {
      validatePool(candidate, cols, category);
      selected = candidate
        .filter((card) => card.selected === true)
        .map((card) => cardKey(card.id));
    }
  } catch {
    /* Old selection cache is optional; canonical cards remain. */
  }
  const selectedIds = new Set(selected);
  const byId = new Map(
    cols.statementList.map((card) => [cardKey(card.id), card]),
  );
  return pool.map((item) => ({
    ...byId.get(cardKey(item.id)),
    selected: selectedIds.has(cardKey(item.id)),
  }));
}

function fromLegacy(storage) {
  const cols = read(storage, "newCols");
  const distribution = read(storage, "finalSortColData");
  validateColumns(cols, distribution);
  const steps = read(storage, "thinDisplayControllerArray");
  if (!Array.isArray(steps)) throw new Error("Missing thinning schedule.");
  return validateState({
    sessionId: identity(storage),
    status: "active",
    cols,
    distribution,
    steps,
    pos: loadPool(
      storage,
      "posSorted",
      "selectedPosItems",
      cols,
      "greenChecked",
    ),
    neg: loadPool(
      storage,
      "negSorted",
      "selectedNegItems",
      cols,
      "pinkChecked",
    ),
  });
}

function legacyProjection(state) {
  const strip = (pool) => pool.map((card) => ({ ...card, selected: false }));
  const result = {
    newCols: json(state.cols),
    posSorted: json(strip(state.pos)),
    negSorted: json(strip(state.neg)),
    selectedPosItems: json(state.pos),
    selectedNegItems: json(state.neg),
    thinDisplayControllerArray: json(state.steps),
  };
  if (state.status === "complete")
    result.columnStatements = json(state.finalCols);
  return result;
}

const basisKeys = ["newCols", "thinDisplayControllerArray", "finalSortColData"];
const basis = (storage) =>
  Object.fromEntries(basisKeys.map((key) => [key, storage.getItem(key)]));
const sameBasis = (storage, state) =>
  storage.getItem("newCols") === json(state.cols) &&
  storage.getItem("thinDisplayControllerArray") === json(state.steps) &&
  storage.getItem("finalSortColData") === json(state.distribution);

function checkIdentity(storage, state) {
  if (identity(storage) !== state.sessionId)
    throw new Error("This survey session has changed. Reopen thinning.");
}

function finishCommit(storage, record) {
  checkIdentity(storage, record.state);
  const projection = legacyProjection(record.state);
  for (const [key, value] of Object.entries(projection)) {
    if (storage.getItem(key) !== value) storage.setItem(key, value);
  }
  // Only mark the write complete after every compatibility key is saved.
  storage.setItem(
    CHECKPOINT_KEY,
    json({ state: record.state, pending: false }),
  );
  return record.state;
}

// A write-ahead checkpoint makes interrupted multi-key writes repeatable.
// The session ID changes for chained surveys; legacy basis checks prevent
// accidentally replaying an unrelated presort, including older no-ID setups.
export function loadThinningState(storage = localStorage) {
  let record;
  const raw = storage.getItem(CHECKPOINT_KEY);
  if (raw !== null) {
    try {
      record = JSON.parse(raw);
    } catch {
      throw new Error("The thinning checkpoint is damaged.");
    }
  }
  if (record?.state?.sessionId === identity(storage) && record.state) {
    const state = validateState(record.state);
    if (record.pending) {
      const after = {
        newCols: json(state.cols),
        thinDisplayControllerArray: json(state.steps),
        finalSortColData: json(state.distribution),
      };
      if (
        basisKeys.every((key) => {
          const current = storage.getItem(key);
          return (
            current !== null &&
            (current === record.before?.[key] || current === after[key])
          );
        })
      )
        return finishCommit(storage, record);
      throw new Error(
        "The saved presort has changed during a thinning update.",
      );
    }
    if (sameBasis(storage, state)) {
      if (
        state.status !== "complete" ||
        storage.getItem("columnStatements") === json(state.finalCols)
      )
        return state;
      // With a known session, the checkpoint is authoritative; restore
      // missing output, but don't silently replace changed downstream data.
      if (state.sessionId && storage.getItem("columnStatements") === null) {
        storage.setItem("columnStatements", json(state.finalCols));
        return state;
      }
      if (state.sessionId)
        throw new Error("The completed sort output has changed.");
    }
  }
  return fromLegacy(storage);
}

export function saveThinningState(state, storage = localStorage) {
  validateState(state);
  checkIdentity(storage, state);
  const record = { state, pending: true, before: basis(storage) };
  if (basisKeys.some((key) => record.before[key] === null))
    throw new Error("The presort data is missing.");
  storage.setItem(CHECKPOINT_KEY, json(record));
  return finishCommit(storage, record);
}

export function toggleCard(state, id) {
  const step = state.steps[0];
  if (state.status !== "active" || !step) return state;
  const key = sideKey(step.side);
  if (!state[key].some((card) => cardKey(card.id) === cardKey(id)))
    throw new Error("Unknown selection.");
  return {
    ...state,
    [key]: state[key].map((card) =>
      cardKey(card.id) === cardKey(id)
        ? { ...card, selected: !card.selected }
        : card,
    ),
  };
}

export function completeStep(state) {
  validateState(state);
  const step = state.steps[0];
  if (state.status !== "active" || !step)
    throw new Error("No active thinning step.");
  const key = sideKey(step.side);
  const selected = state[key].filter((card) => card.selected === true);
  if (selected.length !== step.maxNum)
    throw new Error("Select exactly the requested number of statements.");
  const cols = moveSelectedCards(
    state.cols,
    selected,
    step.targetCol,
    state.distribution,
  );
  return validateState({
    ...state,
    cols,
    steps: state.steps.slice(1),
    [key]: state[key].filter((card) => !card.selected),
  });
}

export function completeThinning(state, random = Math.random) {
  validateState(state);
  if (state.status === "complete") return state;
  if (state.steps.length) throw new Error("Thinning steps remain.");
  const finalCols = finishThinningSorts(state.cols, state.distribution, random);
  return validateState({ ...state, status: "complete", finalCols });
}
