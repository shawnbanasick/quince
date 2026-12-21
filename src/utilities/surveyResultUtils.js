// Keep the resultsSurvey format compatible with existing desktop/submission code.
export const REQUIRED_UNANSWERED = "no-*?*-response";
export const OPTIONAL_UNANSWERED = "no response";
export const DRAFT_PREFIX = "m_SurveyDraft:";
export const isTrue = (value) => value === true || value === "true";
export const questionKey = (opts) => `itemNum${opts.itemNum}`;
export const unanswered = (opts) => isTrue(opts.required) ? REQUIRED_UNANSWERED : OPTIONAL_UNANSWERED;
export const splitOptions = (value) => typeof value === "string"
  ? value.split(";;;").map((s) => s.trim()).filter(Boolean) : [];
export const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

export function readJSON(key, fallback = null, validate = () => true) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    const value = JSON.parse(raw);
    return validate(value) ? value : fallback;
  } catch (error) {
    console.error(`Could not read ${key}`, error);
    return fallback;
  }
}

export function getSurveyResults() {
  return readJSON("resultsSurvey", null, isRecord);
}

export function ratingSize(type) {
  return ({ rating2: 2, rating5: 5, rating7: 7, rating10: 10 })[type];
}
export function ratingRows(opts) {
  // Preserve the existing two-point fallback for empty row labels.
  const rows = splitOptions(opts.options);
  return opts.type === "rating2" && rows.length === 0 ? ["", ""] : rows;
}

const missing = (value) => value == null || value === REQUIRED_UNANSWERED ||
  value === OPTIONAL_UNANSWERED || (typeof value === "string" && !value.trim());
const validNumber = (n, max) => Number.isInteger(n) && n >= 1 && n <= max;
export const hasResult = (value) => !missing(value);

// Validate the actual serialized response. Other text stays optional, as before.
export function isCompleteAnswer(opts, value) {
  if (opts.type === "information") return true;
  if (missing(value)) return false;
  const size = ratingSize(opts.type);
  if (size) {
    const parts = String(value).split(",");
    return parts.length === ratingRows(opts).length && parts.length > 0 &&
      parts.every((part) => validNumber(Number(part), size));
  }
  if (opts.type === "radio" || opts.type === "checkbox" || opts.type === "select" || opts.type === "likert") {
    const count = opts.type === "likert" ? splitScale(opts.scale).length : splitOptions(opts.options).length;
    const canHaveOther = isTrue(opts.other) && ["radio", "checkbox"].includes(opts.type);
    const match = canHaveOther ? String(value).match(/^([0-9,]+)(?:-(.*))?$/s) : String(value).match(/^([0-9,]+)$/);
    if (!match) return false;
    const selected = match[1].split(",").map(Number);
    if (["radio", "likert"].includes(opts.type) && selected.length !== 1) return false;
    return selected.every((n) => validNumber(n, count)) &&
      new Set(selected).size === selected.length &&
      (match[2] === undefined || selected.includes(count));
  }
  if (opts.type === "text" || opts.type === "textarea") {
    if (typeof value !== "string" || !value.trim()) return false;
    if (opts.type === "text" && isTrue(opts.restricted) && !/^\d+$/.test(value)) return false;
    // Validate non-empty output; sanitizeString is responsible for the exported text.
    return true;
  }
  return !missing(value);
}

// Blank Likert anchors can represent intentionally unlabeled scale points.
export const splitScale = (value) => typeof value === "string" && value !== "" ? value.split(";;;") : [];

export function checkSurveyNavigation(questions, requiredDefaults = {}) {
  const results = getSurveyResults();
  if (!results || persistenceFailures.size) return false;
  if (Array.isArray(questions)) {
    for (const opts of questions) {
      if (!opts || opts.type === "information") continue;
      const key = questionKey(opts);
      if (isTrue(opts.required) || requiredDefaults?.[key] === REQUIRED_UNANSWERED) {
        if (!isCompleteAnswer(opts, results[key])) return false;
      }
    }
  }
  // Preserve previous validation for any required keys not represented in the question list.
  for (const [key, value] of Object.entries(requiredDefaults || {})) {
    if (value === REQUIRED_UNANSWERED && missing(results[key])) return false;
  }
  return !Object.values(results).includes(REQUIRED_UNANSWERED);
}

const persistenceFailures = new Map();
export function getPendingSurveyAnswer(opts) {
  return persistenceFailures.get(questionKey(opts));
}
export function resetSurveyPersistenceFailures() {
  persistenceFailures.clear();
}

export function saveSurveyAnswer(opts, draft, result) {
  const key = questionKey(opts);
  const draftKey = DRAFT_PREFIX + key;
  let previousDraft;
  let wroteDraft = false;
  try {
    const results = getSurveyResults();
    // A missing/invalid aggregate must not be silently replaced with an empty one.
    if (!results) throw new Error("Survey results are not initialized or cannot be read.");
    previousDraft = localStorage.getItem(draftKey);
    localStorage.setItem(draftKey, JSON.stringify(draft));
    wroteDraft = true;
    localStorage.setItem("resultsSurvey", JSON.stringify({ ...results, [key]: result }));
    persistenceFailures.delete(key);
    return true;
  } catch (error) {
    if (wroteDraft) {
      try {
        if (previousDraft === null) localStorage.removeItem(draftKey);
        else localStorage.setItem(draftKey, previousDraft);
      } catch (rollbackError) {
        console.error("Could not restore survey draft", rollbackError);
      }
    }
    persistenceFailures.set(key, { draft, result });
    console.error("Could not save survey response", key, error);
    return false;
  }
}

// Decode older numbered responses; split only at the first hyphen so text can contain hyphens.
export function decodeChoice(value, count) {
  if (missing(value)) return { selected: [], other: "" };
  const match = String(value).match(/^([0-9,]+)(?:-(.*))?$/s);
  if (!match) return { selected: [], other: "" };
  return {
    selected: [...new Set(match[1].split(",").map(Number).filter((n) => validNumber(n, count)))],
    other: match[2] && match[2] !== "no input" ? match[2] : "",
  };
}

export function decodeRating(opts, value) {
  const rows = ratingRows(opts).length;
  const size = ratingSize(opts.type);
  if (hasResult(value)) {
    const parts = String(value).split(",");
    if (parts.length === rows) return parts.map((part) => validNumber(Number(part), size) ? Number(part) : null);
  }
  // The old application saved a boolean matrix for incomplete required ratings.
  const legacy = readJSON(questionKey(opts), null, Array.isArray);
  if (legacy?.length === rows && legacy.every((row) =>
    Array.isArray(row) && row.length === size && row.every((v) => typeof v === "boolean") &&
    row.filter(Boolean).length <= 1)) {
    return legacy.map((row) => row.includes(true) ? row.indexOf(true) + 1 : null);
  }
  return Array(rows).fill(null);
}

export function ratingResult(opts, values) {
  if (isTrue(opts.required) && (!values.length || values.some((v) => v === null))) return REQUIRED_UNANSWERED;
  if (!values.some((v) => v !== null)) return unanswered(opts);
  return values.map((v) => v === null ? "nr" : v).join(",");
}

// Both presentation modes call the same serializers and selection reducer.
export function toggleChoice(selected, position, multiple) {
  if (!multiple) return [position];
  return selected.includes(position)
    ? selected.filter((n) => n !== position)
    : [...selected, position].sort((a, b) => a - b);
}

export function choiceResult(opts, draft, count, multiple, sanitize) {
  const { selected, other } = draft;
  if (!selected.length) return unanswered(opts);
  if (isTrue(opts.other) && selected.includes(count)) {
    const cleaned = other.trim() ? sanitize(other.trim()) : "";
    return `${selected.join(",")}-${cleaned || "no input"}`;
  }
  return multiple ? selected.join(",") : selected[0];
}

export function textLimits(opts, multiline = false) {
  const restricted = !multiline && isTrue(opts.restricted);
  const raw = opts.limitLength;
  const maxLength = !multiline && isTrue(opts.limited) && raw != null &&
    String(raw).trim() !== "" && Number.isInteger(Number(raw)) && Number(raw) >= 0
    ? Number(raw) : undefined;
  return { restricted, maxLength };
}

export function filterText(text, { restricted, maxLength }) {
  const filtered = restricted ? text.replace(/\D/g, "") : text;
  return maxLength === undefined ? filtered : filtered.slice(0, maxLength);
}

export function textResult(opts, text, limits, sanitize) {
  const filtered = filterText(text, limits);
  const cleaned = filtered.trim() ? sanitize(filtered) : "";
  return typeof cleaned === "string" && cleaned.trim() ? cleaned : unanswered(opts);
}

export function restoreSurveyDraft(opts, restore, validate, serialize) {
  const pending = getPendingSurveyAnswer(opts);
  if (pending && validate(pending.draft)) return pending.draft;
  const result = getSurveyResults()?.[questionKey(opts)];
  const saved = readJSON(DRAFT_PREFIX + questionKey(opts), null, validate);
  // Earlier mobile drafts use this same key and format. Only trust drafts
  // that agree with the saved export (including incomplete required matrices).
  if (saved !== null && serialize(saved) === result) return saved;
  return restore(result);
}
