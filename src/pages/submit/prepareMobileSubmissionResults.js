import createMobilePresortResultsObject from "./createMobilePresortResultsObject.js";
import { minWordCount } from "../postsort/minWordCount.js";
import createBaserowObject from "./createBaserowObject.js";
import mobileConvertObjectToBaserowResults from "../sort/mobileConvertObjectToBaserowResults.js";
import { isEnabled, isDisabled, readStorageJson, mergeFields, getParticipantIds } from "./submissionUtilities.js";

export const recoveryKeys = [
  "m_PresortResults",
  "m_SortArray1",
  "m_SortCharacteristicsArray",
  "columnStatements",
  "resultsPresort",
  "resultsSort",
  "resultsPostsort",
  "resultsSurvey",
  "m_PostSortResultsObj",
  "m_MinWordCountPostsortObject",
  "allCommentsObj",
  "randomId",
  "partId",
  "urlUsercode",
  "usercode",
  "sessionId",
  ...["consent", "landing", "presort", "thinning", "sort", "postsort", "survey"].map((page) => `timeOn${page}Page`),
];

export function createRecoverySnapshot(storage) {
  const raw = {};

  for (const key of recoveryKeys) {
    try {
      const value = storage.getItem(key);

      if (value !== null) raw[key] = value;
    } catch {
      // Recover as many of the allowlisted keys as possible.
    }
  }

  return {
    format: "KADE mobile recovery (not a completed submission)",
    raw,
  };
}

function expectedCount(statementsObj, mapObj) {
  const n = Number(statementsObj?.totalStatements);

  if (Number.isSafeInteger(n) && n > 0) return n;

  const pattern = Object.values(mapObj?.qSortPattern ?? {}).map(Number);

  if (pattern.length && pattern.every((v) => Number.isSafeInteger(v) && v >= 0)) {
    return pattern.reduce((a, b) => a + b, 0);
  }

  return 0;
}

// For unforced sorts, determine the expected postsort
// responses from actual card placements, not planned
// column capacities.

function actualPostsortSlots(sort, characteristics, mapObj, config) {
  const headers = mapObj?.qSortHeaderNumbers;

  if (!Array.isArray(headers) || headers.length < 2) {
    throw new Error("The Q-sort column ranks could not be determined.");
  }

  const rankNumber = (value) => (value == null || String(value).trim() === "" ? NaN : Number(value));

  const ranks = headers.map(rankNumber);

  if (ranks.some((rank) => !Number.isFinite(rank)) || new Set(ranks).size !== ranks.length) {
    throw new Error("The Q-sort column ranks are invalid.");
  }

  const ascending = [...ranks].sort((a, b) => a - b);

  const enabled = (value) => value === true || value === "true";

  const selected = new Set([
    ...ascending.slice(-(enabled(config.showSecondPosColumn) ? 2 : 1)),
    ...ascending.slice(0, enabled(config.showSecondNegColumn) ? 2 : 1),
  ]);

  return sort.flatMap((item, index) => {
    const col = rankNumber(characteristics[index]?.value);

    if (!ranks.includes(col)) {
      throw new Error("The Q sort contains an invalid column rank.");
    }

    return selected.has(col)
      ? [
          {
            col,
            id: String(item.id ?? item.statementNum),
            index,
          },
        ]
      : [];
  });
}

function postSortEntries(storage, config, sort, characteristics, mapObj) {
  const raw = readStorageJson(storage, "resultsPostsort");

  const entries = Object.entries(raw).filter(([key]) => !key.startsWith("textArea-"));

  const parse = (key) => {
    // Accept both the statement-ID and legacy
    // positional representations.

    const positional = /^column(N)?(\d+)_(\d+)$/.exec(key);

    const identified = /^column(N)?(\d+):\(([^)]+)\)$/.exec(key);

    const match = positional || identified;

    if (!match) {
      throw new Error("A post-sort response has an invalid column key.");
    }

    return {
      col: Number(match[2]) * (match[1] ? -1 : 1),
      position: positional ? Number(match[3]) : null,
      id: identified ? match[3] : null,
    };
  };

  const required = isEnabled(config.postsortCommentsRequired);

  const minRequired = isEnabled(config.requireMinCommentLength);

  const configuredMin = Number(config.minWordCountValuePostsort);

  const minimum = minRequired && Number.isFinite(configuredMin) ? Math.max(0, configuredMin) : 1.5;

  const pattern = mapObj?.qSortPattern;

  const unforced = config.allowUnforcedSorts === true || config.allowUnforcedSorts === "true";

  let expectedSlots = null;

  // IMPORTANT:
  // Unforced sorts use actual statement placements.
  // Forced sorts retain the original pattern validation.

  if (unforced) {
    expectedSlots = actualPostsortSlots(sort, characteristics, mapObj, config);
  } else if (
    Array.isArray(pattern) &&
    pattern.length >= 2 &&
    pattern.every((value) => Number.isSafeInteger(Number(value)) && Number(value) >= 0) &&
    pattern.reduce((sum, value) => sum + Number(value), 0) === sort.length
  ) {
    const pos = Number(pattern[0]) + (isEnabled(config.showSecondPosColumn) ? Number(pattern[1]) : 0);

    const neg = Number(pattern.at(-1)) + (isEnabled(config.showSecondNegColumn) ? Number(pattern.at(-2)) : 0);

    const indexes = new Set([
      ...Array.from({ length: pos }, (_, i) => i),
      ...Array.from({ length: neg }, (_, i) => sort.length - neg + i),
    ]);

    expectedSlots = [...indexes].map((index) => ({
      col: Number(characteristics[index].value),
      id: String(sort[index].id ?? sort[index].statementNum),
      index,
    }));
  }

  const seenIds = new Set();
  const perColumn = new Map();

  const sortOrder = new Map(sort.map((item, index) => [String(item.id ?? item.statementNum), index]));

  if (required && !entries.length && (!unforced || expectedSlots.length > 0)) {
    throw new Error("Required post-sort comments are missing.");
  }

  const parsedEntries = entries.map(([key, value]) => {
    const parsed = parse(key);

    if (value != null && typeof value !== "string") {
      throw new Error("Invalid post-sort response.");
    }

    const comment = value?.replace(/^\([^)]+\):\s*/, "").trim() ?? "";

    if (required && (!comment || /^no response$/i.test(comment) || minWordCount(comment).totalWords < minimum)) {
      throw new Error("A required post-sort comment is incomplete or too short.");
    }

    if (parsed.id !== null) {
      if (seenIds.has(parsed.id) || !sortOrder.has(parsed.id)) {
        throw new Error("Invalid or duplicate post-sort statement ID.");
      }

      if (
        Number(characteristics[sortOrder.get(parsed.id)].value) !== parsed.col ||
        (expectedSlots && !expectedSlots.some((slot) => slot.id === parsed.id && slot.col === parsed.col))
      ) {
        throw new Error("A post-sort comment does not match the current Q sort.");
      }

      seenIds.add(parsed.id);
    }

    perColumn.set(parsed.col, (perColumn.get(parsed.col) || 0) + 1);

    return {
      key,
      value,
      ...parsed,
    };
  });

  if (expectedSlots) {
    // In unforced mode, expectedCounts represents the
    // actual number of statements in each column.
    // The configured column capacity is not enforced.

    const expectedCounts = new Map();

    for (const slot of expectedSlots) {
      expectedCounts.set(slot.col, (expectedCounts.get(slot.col) || 0) + 1);
    }

    for (const [col, count] of perColumn) {
      if (count > (expectedCounts.get(col) || 0)) {
        throw new Error("Unexpected post-sort comments.");
      }
    }

    if (required && [...expectedCounts].some(([col, count]) => perColumn.get(col) !== count)) {
      throw new Error("Required post-sort comments are missing.");
    }
  }

  return parsedEntries
    .sort(
      (a, b) => b.col - a.col || (a.position ?? sortOrder.get(a.id) ?? 0) - (b.position ?? sortOrder.get(b.id) ?? 0),
    )
    .map(({ key, value }) => [key, value]);
}

export default function prepareMobileSubmissionResults({
  storage,
  config,
  statementsObj,
  mapObj,
  createId,
  dateString,
}) {
  const presort = readStorageJson(storage, "m_PresortResults", {
    required: true,
    array: true,
  });

  const sort = readStorageJson(storage, "m_SortArray1", {
    required: true,
    array: true,
  });

  const characteristics = readStorageJson(storage, "m_SortCharacteristicsArray", {
    required: true,
    array: true,
  });

  const presortResults = createMobilePresortResultsObject(presort);

  const sortFields = mobileConvertObjectToBaserowResults(sort, characteristics);

  const expected = expectedCount(statementsObj, mapObj);

  if (expected && sort.length !== expected) {
    throw new Error(`Incomplete Q sort: ${sort.length} of ${expected} statements.`);
  }

  const presortIds = new Set(presort.map((item) => Number(item.statementNum)));

  if (presortIds.size !== sort.length || sort.some((item) => !presortIds.has(Number(item.statementNum)))) {
    throw new Error("Presort and Q-sort statement sets do not match.");
  }

  const ids = getParticipantIds(storage, createId);

  const time = (page) => storage.getItem(`timeOn${page}Page`) ?? "00:00:00";

  const creationDate = config.creationDate || "unknown date";

  const results = {
    r1: `(projectName): ${config.studyTitle || "my Q study"} - ${creationDate}`,
    r2: `(randomId): ${ids.randomId}`,
    r3: `(partId): ${ids.partId}`,
    r4: `(urlUsercode): ${ids.usercode}`,
    r5: `(dateTime): ${dateString}`,
    r6: "(desktop/mobile): mobile",
    r7: `(timeOnConsentPage): ${isDisabled(config.showConsentPage) ? "n/a" : time("consent")}`,
    r8: `(timeOnWelcomePage): ${time("landing")}`,
    r9: `(timeOnPresortPage): ${time("presort")}`,
    r10: `(timeOnRefinePage): ${time("thinning")}`,
    r11: `(timeOnSortPage): ${time("sort")}`,
    r12: `(timeOnPostsortPage): ${isEnabled(config.showPostsort) ? time("postsort") : "n/a"}`,
    r13: `(timeOnSurveyPage): ${isEnabled(config.showSurvey) ? time("survey") : "n/a"}`,
  };

  mergeFields(results, createBaserowObject(presortResults));
  mergeFields(results, sortFields);

  let counter = 22;

  if (isEnabled(config.showPostsort)) {
    const postsortEntries = postSortEntries(storage, config, sort, characteristics, mapObj);

    // Every comment gets its own database field.
    // No combining, padding or capacity restrictions.

    for (const [key, value] of postsortEntries) {
      results[`r${counter++}`] = `${key}: ${value == null || value === "" ? " no response" : value}`;
    }
  }

  if (isEnabled(config.showSurvey)) {
    const survey = readStorageJson(storage, "resultsSurvey");

    for (const [key, value] of Object.entries(survey)) {
      results[`r${counter++}`] = `${key}: ${value ?? "no data"}`;
    }
  }

  for (let field = 1; field < counter; field++) {
    if (typeof results[`r${field}`] !== "string") {
      throw new Error("Incomplete Baserow results.");
    }
  }

  // Preserve the legacy mirror after validation.

  storage.setItem("resultsPresort", JSON.stringify(presortResults));

  return {
    results: Object.freeze(results),
    ids,
  };
}
