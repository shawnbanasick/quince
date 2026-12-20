export const POSTSORT_ARCHIVE_KEY = "postsortCommentsByCardId";

export const readStorageObject = (key, storage = localStorage) => {
  const raw = storage.getItem(key);
  if (raw === null) return {};
  const parsed = JSON.parse(raw);
  if (parsed === null) return {};
  if (typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error(`Invalid stored object: ${key}`);
  }
  return parsed;
};

export const getCommentKey = (column, index) =>
  `textArea-${column}_${index + 1}`;

const getResultKey = (column, index) => `${column}_${index}`;

export const GROUPS = [
  { prefix: "hc", responseKey: "noResponseCheckArrayHC1" },
  { prefix: "hc2", responseKey: "noResponseCheckArrayHC2" },
  { prefix: "lc2", responseKey: "noResponseCheckArrayLC2" },
  { prefix: "lc", responseKey: "noResponseCheckArrayLC1" },
];

const own = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

export const getCardComment = (byCardId, cardId) => {
  const key = String(cardId);
  return own(byCardId, key) ? byCardId[key] : "";
};

// Normalize whitespace for validation only. Keep the raw participant input
// in the archive and in the result fields sent to Baserow as JSON.
const validationComment = (value) => value.replace(/\s+/g, " ").trim();

// Legacy positional records contain the original card ID, unlike the plain
// textarea entries. Only migrate comments whose owner can be identified.
export const migrateLegacyComments = (results, comments) => {
  const byCardId = Object.create(null);
  const records = { ...results, ...comments };

  for (const [position, record] of Object.entries(records)) {
    const slot = /^(.+)_(\d+)$/.exec(position);
    if (!slot || position.startsWith("textArea-") || typeof record !== "string")
      continue;
    const match = /^\(([^)]+)\): ?([\s\S]*)$/.exec(record);
    if (!match) continue;

    const [, id, text] = match;
    const textAreaKey = getCommentKey(slot[1], Number(slot[2]));

    // Only trust the plain text when its companion record identifies the
    // same card and its text agrees with the legacy formatted result.
    const plain = comments[textAreaKey];
    const isBlankMarker = text === "no response";
    if (
      comments[position] === record &&
      typeof plain === "string" &&
      (plain === text || (isBlankMarker && plain === ""))
    ) {
      byCardId[id] = plain;
    } else {
      byCardId[id] = isBlankMarker ? "" : text;
    }
  }
  return byCardId;
};

export const loadPostsortArchive = (storage = localStorage) => {
  const sessionId = storage.getItem("randomId");
  const rawArchive = storage.getItem(POSTSORT_ARCHIVE_KEY);
  if (rawArchive !== null) {
    const archive = readStorageObject(POSTSORT_ARCHIVE_KEY, storage);
    if (!own(archive, "sessionId"))
      throw new Error("Invalid postsort archive session");
    if (archive.sessionId !== sessionId) {
      // Never use an archive (or its positional mirrors) from another session.
      return { sessionId, byCardId: {} };
    }
    if (
      !archive.byCardId ||
      typeof archive.byCardId !== "object" ||
      Array.isArray(archive.byCardId) ||
      Object.values(archive.byCardId).some((value) => typeof value !== "string")
    ) {
      throw new Error("Invalid postsort comment archive");
    }
    return archive;
  }
  return {
    sessionId,
    byCardId: migrateLegacyComments(
      readStorageObject("resultsPostsort", storage),
      readStorageObject("allCommentsObj", storage),
    ),
  };
};

export const withCardComment = (archive, id, value) => {
  if (id == null || typeof value !== "string") {
    throw new Error("A card ID and text are required");
  }
  return {
    ...archive,
    byCardId: { ...archive.byCardId, [String(id)]: value },
  };
};

// These are only the *currently displayed* card slots. Archived cards
// outside these groups never appear in validation or exported results.
export const buildPostsortProjection = (layout, byCardId) => {
  const comments = {};
  const results = {};
  const checks = {};
  const responseArrays = Object.fromEntries(
    GROUPS.map(({ responseKey }) => [responseKey, []]),
  );
  let count = 0;
  for (const group of layout) {
    const metadata = GROUPS.find(({ prefix }) => prefix === group.prefix);
    if (!metadata) throw new Error(`Unknown postsort group: ${group.prefix}`);
    group.cardIds.forEach((rawId, index) => {
      if (rawId == null) throw new Error("A postsort card is missing its ID");
      const id = String(rawId);
      const identifier = getResultKey(group.column, index);
      const commentKey = getCommentKey(group.column, index);
      const saved = own(byCardId, id);
      const rawComment = getCardComment(byCardId, id);
      const validationText = validationComment(rawComment);
      const hasComment = validationText.length > 0;
      checks[`${group.prefix}-${index}`] = hasComment;
      responseArrays[metadata.responseKey].push(`${identifier}: ${id}`);
      count += 1;

      // Match legacy behavior: untouched cards are missing from results,
      // whereas explicitly cleared comments are stored as "no response".
      if (saved) {
        // This is a JSON string value, not a CSV cell. Do not escape or
        // remove commas, quotes, markup-like text, whitespace or line breaks.
        const formatted = `(${id}): ${hasComment ? rawComment : "no response"}`;
        results[identifier] = formatted;
        comments[identifier] = formatted;
        comments[commentKey] = validationText;
      }
    });
  }
  return { comments, results, checks, responseArrays, count };
};

const writeIfChanged = (storage, key, value) => {
  const serialized = JSON.stringify(value);
  if (storage.getItem(key) !== serialized) storage.setItem(key, serialized);
};

export const persistPostsortSnapshot = (
  archive,
  projection,
  storage = localStorage,
) => {
  if (storage.getItem("randomId") !== archive.sessionId) {
    throw new Error("Participant session changed while saving comments");
  }
  // Archive first, so a failure writing a legacy mirror cannot lose the
  // participant's comment. A later save can reconstruct every mirror.
  writeIfChanged(storage, POSTSORT_ARCHIVE_KEY, archive);
  writeIfChanged(storage, "allCommentsObj", projection.comments);
  writeIfChanged(storage, "resultsPostsort", projection.results);
  for (const [key, array] of Object.entries(projection.responseArrays)) {
    writeIfChanged(storage, key, array);
  }
  writeIfChanged(storage, "postsortCommentCardCount", projection.count);
};

export const updateCompletionChecks = (existing, checks) => {
  const next = Object.fromEntries(
    Object.entries(existing ?? {}).filter(
      ([key]) => !/^(hc2?|lc2?)-\d+$/.test(key),
    ),
  );
  Object.assign(next, checks);
  return next;
};

export const resetPostsortComments = (storage = localStorage) => {
  storage.removeItem(POSTSORT_ARCHIVE_KEY);
  storage.removeItem("resultsPostsort");
  storage.removeItem("postsortCommentCardCount");
  for (const { responseKey } of GROUPS) storage.removeItem(responseKey);
  storage.setItem("allCommentsObj", "{}");
};
