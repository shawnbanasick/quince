import { useEffect, useRef, useState } from "react";
import axios from "axios";
import { v4 as uuid } from "uuid";
import { getTableId, createSubmissionController, REQUEST_TIMEOUT_MS } from "./baserowSubmissionState.js";

export default function useBaserowSubmission({ results, ids, config, onSuccess, onStatus }) {
  const [state, setState] = useState({ status:"checking", code:"" });
  const callbacks = useRef({ onSuccess, onStatus });
  const controller = useRef(null);
  const payload = useRef(results);
  useEffect(() => { callbacks.current = { onSuccess, onStatus }; }, [onSuccess, onStatus]);
  const tableId = getTableId(config.baserowDatabaseIdNumber);
  const token = typeof config.baserowToken === "string" ? config.baserowToken.trim() : "";

  // The parent keys this component by participant, study session and table.
  useEffect(() => {
    let active;
    try {
      active = createSubmissionController({
        storage:localStorage,
        identity:{ participantRandomId:ids.randomId, tableId, sessionId:ids.sessionId },
        token, results:payload.current, createAttemptId:uuid,
        isOffline:() => typeof navigator !== "undefined" && navigator.onLine === false,
        request:({ results, tableId, token, signal }) => axios({
          method:"POST",
          url:`https://api.baserow.io/api/database/rows/table/${tableId}/?user_field_names=true`,
          headers:{ Authorization:`Token ${token}`, "Content-Type":"application/json" },
          data:results, timeout:REQUEST_TIMEOUT_MS, signal,
          validateStatus: status => status >= 200 && status < 300,
        }),
        onState:next => {
          setState(next);
          callbacks.current.onStatus?.(next);
          if (next.status === "success") callbacks.current.onSuccess?.();
        },
      });
      controller.current = active;
      active.initialize();
    } catch {
      const next = { status:"fallback", code:"storage" };
      setState(next);
      callbacks.current.onStatus?.(next);
    }
    return () => {
      active?.dispose();
      controller.current = null;
      callbacks.current.onStatus?.({ status:"idle", code:"" });
    };
    // The immutable submission is created once for this keyed component.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return { ...state, submit:() => controller.current?.submit(), payload:payload.current };
}
