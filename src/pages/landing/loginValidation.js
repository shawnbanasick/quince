// ** opt 2024-06-19 */

// Shared validation for all six login screens.
export const normalizePartId = (value) =>
  typeof value === "string" ? value.trim() : "";

export const normalizeAccessCode = (value) =>
  typeof value === "string" || typeof value === "number"
    ? String(value).trim()
    : "";

export function validateLogin({
  requirePartId,
  requireAccessCode,
  userInputPartId,
  userInputAccessCode,
  configuredAccessCode,
}) {
  const partId = normalizePartId(userInputPartId);
  const expected = normalizeAccessCode(configuredAccessCode);
  const partIdError = requirePartId && partId.length === 0;
  const accessCodeError =
    requireAccessCode &&
    (!expected || normalizeAccessCode(userInputAccessCode) !== expected);

  return {
    partId,
    partIdError: Boolean(partIdError),
    accessCodeError: Boolean(accessCodeError),
    valid: !partIdError && !accessCodeError,
  };
}

// Landing keeps the established localStorage keys for chained surveys.
// Reject a login in an older tab if another tab has replaced its session.
export function assertActiveLandingSession(local, session) {
  const raw = session.getItem("kadeLandingSession");
  if (!raw) return; // Allow the screens to be used independently of Landing.
  const marker = JSON.parse(raw);
  if (!marker?.sessionId || local.getItem("sessionId") !== marker.sessionId) {
    throw new Error("This survey session is no longer active.");
  }
}
