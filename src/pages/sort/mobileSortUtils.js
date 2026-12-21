// ** opt. 2024-12-21 **

// Shared map.xml, storage and sorting helpers.
export function configBoolean(value, fallback = true) {
  const raw = Array.isArray(value) ? value[0] : value;
  if (raw == null || raw === "") return fallback;
  if (typeof raw === "boolean") return raw;
  if (typeof raw === "number") return raw !== 0;
  const normalized = String(raw).trim().toLowerCase();
  if (normalized === "false" || normalized === "0") return false;
  if (normalized === "true" || normalized === "1") return true;
  return fallback;
}

export function getColumnLabelOptions(mapObj) {
  return {
    shouldDisplayNums: configBoolean(mapObj?.useColLabelNums),
    shouldDisplayText: configBoolean(mapObj?.useColLabelText),
    shouldDisplayEmojis: configBoolean(mapObj?.useColLabelEmoji),
  };
}

export function readStoredJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) ?? fallback);
  } catch {
    return fallback;
  }
}

export function writeStoredJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error("Unable to save mobile sort data:", key, error);
    return false;
  }
}

export function positiveSize(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function numericValue(value) {
  if (typeof value !== "number" && typeof value !== "string") return NaN;
  if (typeof value === "string" && !value.trim()) return NaN;
  return Number(value);
}

export function validPattern(pattern, columns, total) {
  return (
    Array.isArray(pattern) &&
    pattern.length === columns &&
    pattern.every((value) => Number.isSafeInteger(value) && value >= 0) &&
    pattern.reduce((sum, value) => sum + value, 0) === total
  );
}

export function swapPositions(items, first, second) {
  if (
    !Number.isInteger(first) ||
    !Number.isInteger(second) ||
    first < 0 ||
    second < 0 ||
    first >= items.length ||
    second >= items.length ||
    first === second ||
    !items[first] ||
    !items[second]
  )
    return null;
  const next = [...items];
  [next[first], next[second]] = [next[second], next[first]];
  return next;
}

// The flat array and pattern run in display order (highest score first).
// For an unforced move at a group boundary, transfer one slot without
// changing the flat order. This also works when the adjacent group is empty.
export function moveStatement(items, pattern, id, direction, unforced) {
  if (direction !== -1 && direction !== 1) return null;
  if (!Array.isArray(items) || !Array.isArray(pattern) || !validPattern(pattern, pattern.length, items.length))
    return null;
  const index = items.findIndex((item) => item.id === id);
  if (index < 0) return null;
  let start = 0;
  let column = -1;
  for (let i = 0; i < pattern.length; i++) {
    if (index < start + pattern[i]) {
      column = i;
      break;
    }
    start += pattern[i];
  }
  if (column < 0) return null;
  const atBoundary = direction === -1 ? index === start : index === start + pattern[column] - 1;
  if (unforced && atBoundary) {
    const adjacent = column + direction;
    if (adjacent < 0 || adjacent >= pattern.length) return null;
    const nextPattern = [...pattern];
    nextPattern[column]--;
    nextPattern[adjacent]++;
    return { items, pattern: nextPattern };
  }
  const nextItems = swapPositions(items, index, index + direction);
  return nextItems ? { items: nextItems, pattern } : null;
}
