// ** opt. 2024-12-21 **
// Keep KADE's existing localStorage keys for the footer and following pages.
// A short-lived write-ahead record allows a partially committed stage to resume.
const JOURNAL = "m_ThinPendingCommit";
const allowed = new Set([
  "newCols",
  "thinDisplayControllerArray",
  "selectedPosItems",
  "selectedNegItems",
  "m_ThinDisplayStatements",
  "m_FinalThinCols",
  "columnStatements",
  "m_ThinningFinished",
]);

export function readRequired(key, validate, storage = localStorage) {
  const raw = storage.getItem(key);
  if (raw === null) throw new Error("Missing saved thinning data: " + key);
  const value = JSON.parse(raw);
  if (!validate(value)) throw new Error("Invalid thinning data: " + key);
  return value;
}

export function readSetting(key, fallback, storage = localStorage) {
  try {
    const value = Number(JSON.parse(storage.getItem(key))?.thin);
    return Number.isFinite(value) && value > 0 ? value : fallback;
  } catch {
    return fallback;
  }
}

export function recoverThinCommit(storage = localStorage) {
  const raw = storage.getItem(JOURNAL);
  if (raw === null) return;
  const entries = JSON.parse(raw);
  if (
    !Array.isArray(entries) ||
    !entries.length ||
    entries.some(
      (e) => !allowed.has(e.key) || !(e.before === null || typeof e.before === "string") || typeof e.after !== "string",
    )
  )
    throw new Error("Invalid thinning recovery record.");
  // Do not replay over an unrelated or reset session.
  if (
    entries.some(({ key, before, after }) => {
      const current = storage.getItem(key);
      return current !== before && current !== after;
    })
  )
    throw new Error("Saved thinning recovery does not match this session.");
  for (const { key, after } of entries) storage.setItem(key, after);
  storage.removeItem(JOURNAL);
}

export function commitThin(values, storage = localStorage) {
  recoverThinCommit(storage);
  const entries = Object.entries(values).map(([key, value]) => {
    if (!allowed.has(key)) throw new Error("Unexpected thinning key: " + key);
    const after = JSON.stringify(value);
    if (typeof after !== "string") throw new Error("Invalid value for " + key);
    return { key, before: storage.getItem(key), after };
  });
  if (entries.length === 1) {
    storage.setItem(entries[0].key, entries[0].after);
    return;
  }
  storage.setItem(JOURNAL, JSON.stringify(entries));
  // If a write fails, leave the recovery record intact. Never advance the UI.
  recoverThinCommit(storage);
}
