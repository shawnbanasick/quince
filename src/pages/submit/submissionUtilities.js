export const isEnabled = (value) => value === true || value === "true";
export const isDisabled = (value) => value === false || value === "false";
export const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
export const own = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

export function readStorageJson(storage, key, { required = false, array = false } = {}) {
  const raw = storage.getItem(key);
  if (raw === null) {
    if (required) throw new Error(`Required results are missing: ${key}.`);
    return array ? [] : {};
  }
  let parsed;
  try { parsed = JSON.parse(raw); }
  catch { throw new Error(`Stored results are unreadable: ${key}.`); }
  if (array ? !Array.isArray(parsed) : !isObject(parsed)) {
    throw new Error(`Stored results have an invalid format: ${key}.`);
  }
  return parsed;
}

export function mergeFields(target, source) {
  if (!isObject(source)) throw new Error("Invalid Baserow result object.");
  for (const [key, value] of Object.entries(source)) {
    if (own(target, key)) throw new Error(`Conflicting Baserow field: ${key}.`);
    target[key] = value;
  }
}

export function formatSubmissionResults(results, delimiter = "\n", trailing = false) {
  const lines = Object.entries(results ?? {}).map(([key, value]) =>
    `${key}: ${typeof value === "object" && value !== null ? JSON.stringify(value) : value ?? "no data"}`);
  return lines.join(delimiter) + (trailing && lines.length ? delimiter : "");
}

export function getParticipantIds(storage, createId) {
  let randomId = storage.getItem("randomId");
  if (!randomId?.trim() || randomId === "not_set") {
    randomId = createId();
    storage.setItem("randomId", randomId);
  }
  const valid = (value) => value?.trim() && value !== "not_set";
  const code = storage.getItem("urlUsercode");
  const legacyCode = storage.getItem("usercode");
  return {
    randomId,
    partId: storage.getItem("partId") || "no part ID",
    usercode: (valid(code) ? code : valid(legacyCode) ? legacyCode : null) || "no usercode set",
    sessionId: storage.getItem("sessionId") || "",
  };
}

export function linkedProjectHref(url, ids, base) {
  try {
    if (typeof url !== "string" || !url.trim()) return null;
    const target = new URL(url, base);
    if (!["http:", "https:"].includes(target.protocol) || target.username || target.password) return null;
    if (!target.pathname.endsWith("/")) target.pathname += "/";
    // Retain the existing landing contract. Same-origin landing preserves
    // randomId and partId in localStorage and creates its own survey session.
    const params = new URLSearchParams({ usercode: ids.usercode });
    target.hash = "/?" + params.toString();
    return target.href;
  } catch { return null; }
}

export function downloadText(text, filename, type = "text/plain;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  try {
    document.body.appendChild(anchor);
    anchor.click();
  } finally {
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
}
