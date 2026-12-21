// ** opt. 2024-12-21 **

import sanitizeString from "../../utilities/sanitizeString";
import { minWordCount } from "./minWordCount";

export const isTrue = (value) => value === true || value === "true";
export const isEnabled = (value) => value !== false && value !== "false";

export function readStored(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) ?? fallback);
  } catch {
    return fallback;
  }
}
const asObject = (value) => (value && typeof value === "object" && !Array.isArray(value) ? value : {});
const stringOr = (...values) => values.find((value) => typeof value === "string") ?? "";
const numericRank = (value) =>
  value === null || value === undefined || String(value).trim() === "" ? NaN : Number(value);
export const draftKey = (id) => `m_PostsortComment(${id})`;
export const resultKey = (card) => `column${String(card.sortValue).replace(/^\+/, "").replace(/^-/, "N")}:(${card.id})`;

export function getPostsortCards(mapObj, configObj) {
  const cards = readStored("m_SortArray1");
  const characteristics = readStored("m_SortCharacteristicsArray");
  const headers = mapObj?.qSortHeaderNumbers;
  if (
    !Array.isArray(cards) ||
    !cards.length ||
    !Array.isArray(characteristics) ||
    cards.length !== characteristics.length ||
    !Array.isArray(headers) ||
    headers.length < 2
  )
    return null;

  const ranks = headers.map(numericRank);
  if (ranks.some((rank) => !Number.isFinite(rank)) || new Set(ranks).size !== ranks.length) return null;
  const ascending = [...ranks].sort((a, b) => a - b);
  const positiveRanks = ascending.slice(-(isTrue(configObj.showSecondPosColumn) ? 2 : 1));
  const negativeRanks = ascending.slice(0, isTrue(configObj.showSecondNegColumn) ? 2 : 1);
  // Extreme columns retain their own side. If both second-column settings
  // select the same middle column, show its statements only once.

  const seen = new Set();
  const positive = [];
  const negative = [];
  for (let index = 0; index < cards.length; index++) {
    const card = cards[index];
    const info = characteristics[index];
    const rank = numericRank(info?.value);
    if (
      card?.id === undefined ||
      card?.id === null ||
      String(card.id) === "" ||
      !ranks.includes(rank) ||
      seen.has(String(card.id))
    )
      return null;
    seen.add(String(card.id));
    const side =
      rank === ascending[ascending.length - 1]
        ? "positive"
        : rank === ascending[0]
          ? "negative"
          : positiveRanks.includes(rank)
            ? "positive"
            : negativeRanks.includes(rank)
              ? "negative"
              : null;
    if (!side) continue;
    const entry = {
      ...card,
      sortValue: info.value,
      header: info.header,
      color: info.color,
      rank,
      emojiIndex: ranks.indexOf(rank),
      side,
    };
    (side === "positive" ? positive : negative).push(entry);
  }
  // Match the original positive-first screen order, most positive first
  // and most negative last; preserve within-column statement order.
  positive.sort((a, b) => b.rank - a.rank);
  negative.sort((a, b) => b.rank - a.rank);
  return [...positive, ...negative];
}

export function readPostsortDrafts(cards) {
  const pos = asObject(readStored("m_PosRequiredStatesObj"));
  const neg = asObject(readStored("m_NegRequiredStatesObj"));
  const mobile = asObject(readStored("m_PostSortResultsObj"));
  const results = asObject(readStored("resultsPostsort"));
  return Object.fromEntries(
    cards.map((card) => {
      const responses = card.side === "positive" ? pos : neg;
      return [
        String(card.id),
        stringOr(readStored(draftKey(card.id)), mobile[resultKey(card)], results[resultKey(card)], responses[card.id]),
      ];
    }),
  );
}

export function getPostsortValidation(configObj) {
  const required = isTrue(configObj.postsortCommentsRequired);
  const enforceMinimum = isTrue(configObj.requireMinCommentLength);
  const parsed = Number(configObj.minWordCountValuePostsort);
  const minimum = enforceMinimum && Number.isFinite(parsed) && parsed >= 0 ? Math.ceil(parsed) : 0;
  return { required, minimum };
}

export function buildPostsortSnapshot(cards, drafts, configObj) {
  const { required, minimum } = getPostsortValidation(configObj);
  const positive = Object.create(null);
  const negative = Object.create(null);
  const validation = Object.create(null);
  const results = Object.create(null);
  for (const card of cards) {
    const raw = stringOr(drafts[card.id]);
    const cleaned = String(sanitizeString(raw) ?? "");
    const count = minWordCount(cleaned).totalWords;
    const valid = !required || (cleaned.trim().length > 0 && count >= minimum);
    (card.side === "positive" ? positive : negative)[card.id] = cleaned;
    validation[card.id] = valid;
    results[resultKey(card)] = cleaned;
  }
  return { positive, negative, validation, results, complete: cards.every((card) => validation[card.id] === true) };
}

// Keep the legacy keys used by submission and other KADE components.
// If storage fails, refuse navigation until a successful write/retry.
let pendingWrite = null;
export function clearPendingPostsortWrite() {
  pendingWrite = null;
}
export function persistPostsort(cards, drafts, configObj) {
  const snapshot = buildPostsortSnapshot(cards, drafts, configObj);
  try {
    for (const card of cards) {
      localStorage.setItem(draftKey(card.id), JSON.stringify(drafts[card.id] ?? ""));
    }
    localStorage.setItem("m_PosRequiredStatesObj", JSON.stringify(snapshot.positive));
    localStorage.setItem("m_NegRequiredStatesObj", JSON.stringify(snapshot.negative));
    localStorage.setItem("m_PostSortResultsObj", JSON.stringify(snapshot.results));
    localStorage.setItem("resultsPostsort", JSON.stringify(snapshot.results));
    // Write the validation object last, after the submission data.
    localStorage.setItem("m_MinWordCountPostsortObject", JSON.stringify(snapshot.validation));
    pendingWrite = null;
    return { ...snapshot, saved: true };
  } catch (error) {
    pendingWrite = { cards, drafts };
    console.error("Unable to save postsort responses", error);
    return { ...snapshot, saved: false };
  }
}

export function checkPostsortNavigation(mapObj, configObj) {
  const cards = getPostsortCards(mapObj, configObj);
  if (!cards) return false;
  // Retry an unsuccessful save using the latest in-memory text, not older
  // storage. Never reuse failed drafts for a different card/rank selection.
  if (pendingWrite) {
    const signature = (items) => JSON.stringify(items.map(resultKey));
    if (signature(cards) !== signature(pendingWrite.cards)) return false;
    const retry = persistPostsort(cards, pendingWrite.drafts, configObj);
    return retry.saved && retry.complete;
  }
  const snapshot = persistPostsort(cards, readPostsortDrafts(cards), configObj);
  return snapshot.saved && snapshot.complete;
}
