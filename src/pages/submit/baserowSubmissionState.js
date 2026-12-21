// Same marker key and state names as the desktop submission workflow.
export const RECORD_KEY = "baserowSubmissionRecord";
export const MAX_ATTEMPTS = 2;
export const REQUEST_TIMEOUT_MS = 30000;

export function getTableId(value) {
  const n = Number(value);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}
export const sameIdentity = (record, identity) =>
  record?.participantRandomId === identity.participantRandomId &&
  record?.tableId === identity.tableId &&
  (!record.sessionId || !identity.sessionId || record.sessionId === identity.sessionId);

export function readRecord(storage, identity) {
  const raw = storage.getItem(RECORD_KEY);
  if (raw === null) return null;
  const record = JSON.parse(raw);
  if (!record || typeof record !== "object" || Array.isArray(record)) throw new Error("Invalid submission marker.");
  if (!sameIdentity(record, identity)) return null;
  if (!["pending", "confirmed", "uncertain", "rejected"].includes(record.state)) throw new Error("Invalid submission marker.");
  return record;
}

export function writeRecord(storage, identity, state, extra = {}) {
  // Only local submission metadata, never answers or credentials.
  storage.setItem(RECORD_KEY, JSON.stringify({ ...identity, ...extra, state }));
}

export function finishRecord(storage, identity, attemptId, state, extra = {}) {
  const record = readRecord(storage, identity);
  if (record?.state === "pending" && record.attemptId === attemptId) {
    writeRecord(storage, identity, state, { ...extra, attemptId });
  }
}

export function classifyFailure(error) {
  const status = error?.response?.status;
  if (status === 429) return { kind: "rejected", retryable: true, code: "busy" };
  if ([400,401,403,404,405,413,415,422].includes(status)) {
    return { kind: "rejected", retryable: false, code: "rejected" };
  }
  // An HTTP/network timeout or abort does not prove the row was not created.
  return { kind: "uncertain", retryable: false, code: "uncertain" };
}

export function restoreState(record) {
  if (record?.state === "confirmed") return { status: "success", code: "" };
  if (["pending","uncertain"].includes(record?.state)) return { status: "uncertain", code: "uncertain" };
  if (record?.terminal) return { status: "fallback", code: record.code || "rejected" };
  if (record?.offlineAttempts >= MAX_ATTEMPTS) return { status: "fallback", code: "offlineExhausted" };
  if (record?.rejectedAttempts >= MAX_ATTEMPTS) return { status: "fallback", code: "busy" };
  return { status: "idle", code: "" };
}

export function registerOffline(record) {
  const offlineAttempts = (record?.offlineAttempts || 0) + 1;
  return {
    offlineAttempts,
    rejectedAttempts: record?.rejectedAttempts || 0,
    terminal: offlineAttempts >= MAX_ATTEMPTS,
    code: offlineAttempts >= MAX_ATTEMPTS ? "offlineExhausted" : "offline",
  };
}

// Framework-independent controller: the UI only renders transitions and
// delegates attempts. Inject the request and storage for deterministic tests.
export function createSubmissionController({ storage, identity, token, results, request,
  isOffline, createAttemptId, onState }) {
  let state = { status:"checking", code:"" };
  let locked = false;
  let disposed = false;
  let controller = null;
  const transition = (next) => {
    state = next;
    if (!disposed) onState(next);
  };
  const configured = () => Boolean(identity.participantRandomId && identity.tableId && token);
  const initialize = () => {
    try {
      transition(configured() ? restoreState(readRecord(storage, identity)) :
        { status:"fallback", code:"configuration" });
    } catch { transition({ status:"fallback", code:"storage" }); }
  };
  const submit = async () => {
    if (disposed || locked || !["idle","error"].includes(state.status)) return;
    locked = true;
    try {
      if (!configured()) { transition({ status:"fallback", code:"configuration" }); return; }
      const record = readRecord(storage, identity);
      const restored = restoreState(record);
      if (restored.status !== "idle") { transition(restored); return; }
      if (isOffline()) {
        const offline = registerOffline(record);
        writeRecord(storage, identity, "rejected", offline);
        transition({ status: offline.terminal ? "fallback" : "error", code:offline.code });
        return;
      }
      const attemptId = createAttemptId();
      controller = new AbortController();
      writeRecord(storage, identity, "pending", {
        attemptId, offlineAttempts:0, rejectedAttempts:record?.rejectedAttempts || 0,
      });
      transition({ status:"submitting", code:"" });
      try {
        await request({ results, tableId:identity.tableId, token, signal:controller.signal });
      } catch (error) {
        const failure = classifyFailure(error);
        const rejectedAttempts = (record?.rejectedAttempts || 0) + 1;
        const terminal = !failure.retryable || rejectedAttempts >= MAX_ATTEMPTS;
        try {
          finishRecord(storage, identity, attemptId, failure.kind, {
            rejectedAttempts, offlineAttempts:0, terminal, code:failure.code,
          });
        } catch { transition({ status:"uncertain", code:"uncertain" }); return; }
        transition({
          status: failure.kind === "uncertain" ? "uncertain" : terminal ? "fallback" : "error",
          code:failure.code,
        });
        return;
      }
      try { finishRecord(storage, identity, attemptId, "confirmed"); }
      catch { /* The pending marker remains; do not retry a successful POST. */ }
      transition({ status:"success", code:"" });
    } catch { transition({ status:"fallback", code:"storage" }); }
    finally { controller = null; locked = false; }
  };
  return {
    initialize, submit, getState: () => state,
    dispose: () => { disposed = true; controller?.abort(); },
  };
}
