// ** opt 2026-12-20 */

import React, { useEffect, useRef, useState } from "react";
import styled from "styled-components";
import ReactHtmlParser from "html-react-parser";
import decodeHTML from "../../utilities/decodeHTML";
import useSettingsStore from "../../globalState/useSettingsStore";
import useStore from "../../globalState/useStore";
import PromptUnload from "../../utilities/PromptUnload";
import axios from "axios";
import SubmitButtonEmail from "./SubmitButtonEmail";

const getLangObj = (state) => state.langObj;
const getSetTransmittingData = (state) => state.setTransmittingData;
const getSetCheckInternetConnection = (state) =>
  state.setCheckInternetConnection;
const getConfigObj = (state) => state.configObj;
const getSetDisplayGoodbyeMessage = (state) => state.setDisplayGoodbyeMessage;
const getSetDisplayBelowButtonText = (state) => state.setDisplayBelowButtonText;

const REQUEST_TIMEOUT_MS = 30000;
const MAX_REJECTED_ATTEMPTS = 2;
const MAX_OFFLINE_ATTEMPTS = 2;
const SUBMISSION_RECORD_KEY = "baserowSubmissionRecord";

// Store only submission status and its identity, not responses or credentials.
// A marker is written before the POST and survives refresh/back navigation.
const getSubmissionIdentity = (participantRandomId, tableId) => ({
  participantRandomId,
  tableId,
});

const sameIdentity = (record, identity) =>
  record?.participantRandomId === identity.participantRandomId &&
  record?.tableId === identity.tableId;

const readSubmissionRecord = (identity, storage = localStorage) => {
  const raw = storage.getItem(SUBMISSION_RECORD_KEY);
  if (raw === null) return null;
  const record = JSON.parse(raw);
  if (!sameIdentity(record, identity)) return null;
  if (
    !["pending", "confirmed", "uncertain", "rejected"].includes(record.state)
  ) {
    throw new Error("Invalid submission record");
  }
  return record;
};

const writeSubmissionRecord = (identity, state, storage = localStorage) => {
  storage.setItem(
    SUBMISSION_RECORD_KEY,
    JSON.stringify({ ...identity, state }),
  );
};

// A late response from an old participant must not overwrite a newer
// participant's record. A cross-tab race still needs server-side protection.
const finishSubmissionRecord = (identity, state, storage = localStorage) => {
  const current = readSubmissionRecord(identity, storage);
  if (current?.state === "pending") {
    writeSubmissionRecord(identity, state, storage);
  }
};

const getTableId = (value) => {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};

// A timeout or lost response is not evidence that no row was created.
// Only explicitly rejected client requests can safely be retried here.
const classifySubmissionFailure = (error) => {
  const status = error?.response?.status;
  if (status === 429) {
    return {
      kind: "rejected",
      message:
        "The results service is busy. Please wait a moment before trying again.",
      retryable: true,
    };
  }
  if ([400, 401, 403, 404, 405, 413, 415, 422].includes(status)) {
    return {
      kind: "rejected",
      message:
        "The results service rejected this submission. Please contact the researcher and use the alternative submission option.",
      retryable: false,
    };
  }
  // Network error, timeout, conflict, server error, or status unknown.
  return {
    kind: "uncertain",
    message:
      "We could not confirm whether your results reached the database. To avoid sending duplicate results, please do not submit again without checking with the researcher.",
    retryable: false,
  };
};

const SubmitResultsButtonBaserow = ({
  results,
  participantRandomId,
  setShowText,
}) => {
  const langObj = useSettingsStore(getLangObj);
  const configObj = useSettingsStore(getConfigObj);
  const setTransmittingData = useStore(getSetTransmittingData);
  const setCheckInternetConnection = useStore(getSetCheckInternetConnection);
  const setDisplayGoodbyeMessage = useStore(getSetDisplayGoodbyeMessage);
  const setDisplayBelowButtonText = useStore(getSetDisplayBelowButtonText);

  const [status, setStatus] = useState("checking");
  const [message, setMessage] = useState("");
  const [fallbackResults, setFallbackResults] = useState(null);
  const attemptRef = useRef(0);
  const offlineAttemptRef = useRef(0);
  const submittingRef = useRef(false);
  const mountedRef = useRef(false);
  const controllerRef = useRef(null);
  const frozenPayloadRef = useRef(null);

  const tableId = getTableId(configObj?.baserowDatabaseIdNumber);
  const sessionId =
    participantRandomId || localStorage.getItem("randomId") || "";
  const identity = getSubmissionIdentity(sessionId, tableId);

  const updateGlobalState = (transmitting, warning) => {
    // Preserve existing Zustand flags for other parts of the application.
    setTransmittingData(transmitting);
    setCheckInternetConnection(warning);
    setDisplayBelowButtonText(transmitting);
  };

  const showFallback = (nextStatus, explanation, payload) => {
    setStatus(nextStatus);
    setMessage(explanation);
    setFallbackResults(payload);
    setShowText?.(false);
    updateGlobalState(false, false);
  };

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      controllerRef.current?.abort();
      // Keep the durable pending marker: aborting the client does not
      // establish whether Baserow already created a row.
      setTransmittingData(false);
      setCheckInternetConnection(false);
      setDisplayBelowButtonText(false);
    };
  }, [
    setTransmittingData,
    setCheckInternetConnection,
    setDisplayBelowButtonText,
  ]);

  useEffect(() => {
    // The parent keys this component by randomId. Treat a table change
    // within the same mounted submission as a new preparation.
    if (submittingRef.current) return;
    attemptRef.current = 0;
    offlineAttemptRef.current = 0;
    frozenPayloadRef.current = null;
    setMessage("");
    setFallbackResults(null);

    try {
      if (!sessionId || !tableId) {
        setStatus("fallback");
        setMessage(
          "The submission configuration is incomplete. Please contact the researcher.",
        );
        setShowText?.(false);
        return;
      }
      const record = readSubmissionRecord({
        participantRandomId: sessionId,
        tableId,
      });
      if (record?.state === "confirmed") {
        setStatus("success");
        setDisplayGoodbyeMessage(true);
        return;
      }
      if (record?.state === "pending" || record?.state === "uncertain") {
        setStatus("uncertain");
        setMessage(
          "A previous upload could not be confirmed. Please contact the researcher before sending again.",
        );
        setShowText?.(false);
        return;
      }
      setStatus("idle");
      setShowText?.(true);
      setDisplayGoodbyeMessage(false);
    } catch {
      setStatus("fallback");
      setMessage(
        "The previous submission status could not be verified. To avoid duplicate results, please use the alternative submission option.",
      );
      setShowText?.(false);
    } finally {
      setTransmittingData(false);
      setCheckInternetConnection(false);
      setDisplayBelowButtonText(false);
    }
  }, [
    sessionId,
    tableId,
    setShowText,
    setDisplayGoodbyeMessage,
    setTransmittingData,
    setCheckInternetConnection,
    setDisplayBelowButtonText,
  ]);

  const handleClick = async (event) => {
    event.preventDefault();
    if (submittingRef.current || !["idle", "error"].includes(status)) return;

    // Freeze the exact record for this attempt and any safe retries/fallback.
    let payload;
    try {
      payload = frozenPayloadRef.current ?? JSON.parse(JSON.stringify(results));
      frozenPayloadRef.current = payload;
    } catch {
      showFallback(
        "fallback",
        "The results could not be prepared. Please contact the researcher.",
        results,
      );
      return;
    }

    const token =
      typeof configObj?.baserowToken === "string"
        ? configObj.baserowToken.trim()
        : "";

    if (!sessionId || !tableId || !token) {
      showFallback(
        "fallback",
        "The researcher's Baserow configuration is incomplete. Please use the alternative submission option.",
        payload,
      );
      return;
    }

    // A ref closes the gap between a user click and React's next render.
    submittingRef.current = true;
    let controller;
    try {
      const previous = readSubmissionRecord(identity);
      if (previous?.state === "confirmed") {
        submittingRef.current = false;
        setStatus("success");
        setDisplayGoodbyeMessage(true);
        updateGlobalState(false, false);
        return;
      }
      if (previous?.state === "pending" || previous?.state === "uncertain") {
        submittingRef.current = false;
        showFallback(
          "uncertain",
          "A previous upload may already have reached the database. Please contact the researcher before sending again.",
          payload,
        );
        return;
      }
      // An offline browser can be checked BEFORE any POST is attempted.
      // These checks cannot create a Baserow row, so retrying is safe.
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        offlineAttemptRef.current += 1;
        submittingRef.current = false;

        if (offlineAttemptRef.current >= MAX_OFFLINE_ATTEMPTS) {
          showFallback(
            "fallback",
            "Your device still appears to be offline. Please use the alternative submission option. No new upload was attempted.",
            payload,
          );
        } else {
          setStatus("error");
          setMessage(
            "Your device appears to be offline. Please reconnect to the internet and press Submit again.",
          );
          updateGlobalState(false, true);
        }
        return;
      }

      // Reset the connectivity-attempt counter when an upload is attempted.
      offlineAttemptRef.current = 0;
      // Do not start a request if the duplicate-prevention record cannot be
      // persisted. This avoids silently losing the status on a page reload.
      writeSubmissionRecord(identity, "pending");
      controller = new AbortController();
      controllerRef.current = controller;
      setStatus("submitting");
      setMessage("");
      updateGlobalState(true, false);
    } catch {
      submittingRef.current = false;
      showFallback(
        "fallback",
        "The submission status could not be saved. No new upload was started; please contact the researcher.",
        payload,
      );
      return;
    }

    try {
      await axios({
        method: "POST",
        url: `https://api.baserow.io/api/database/rows/table/${tableId}/?user_field_names=true`,
        headers: {
          Authorization: `Token ${token}`,
          "Content-Type": "application/json",
        },
        data: payload,
        timeout: REQUEST_TIMEOUT_MS,
        validateStatus: (status) => status >= 200 && status < 300,
        signal: controller.signal,
      });

      // Do not convert a successful server response into a retryable error
      // simply because writing the confirmation to localStorage failed.
      try {
        finishSubmissionRecord(identity, "confirmed");
      } catch {
        // The pending marker still prevents an automatic second submission.
      }
      if (!mountedRef.current) return;
      setStatus("success");
      setDisplayGoodbyeMessage(true);
    } catch (error) {
      const failure = classifySubmissionFailure(error);
      try {
        finishSubmissionRecord(
          identity,
          failure.kind === "rejected" ? "rejected" : "uncertain",
        );
      } catch {
        // Retain the pending status if a record cannot be updated.
      }
      if (!mountedRef.current) return;

      attemptRef.current += 1;
      if (failure.kind === "uncertain") {
        showFallback("uncertain", failure.message, payload);
      } else if (
        !failure.retryable ||
        attemptRef.current >= MAX_REJECTED_ATTEMPTS
      ) {
        showFallback("fallback", failure.message, payload);
      } else {
        setStatus("error");
        setMessage(failure.message);
        setCheckInternetConnection(false);
      }
    } finally {
      controllerRef.current = null;
      submittingRef.current = false;
      if (mountedRef.current) updateGlobalState(false, false);
    }
  };

  const btnTransferText =
    ReactHtmlParser(decodeHTML(langObj.btnTransfer ?? "")) || "";
  const canSubmit = status === "idle" || status === "error";
  const showAlternative = status === "fallback" || status === "uncertain";

  return (
    <>
      <PromptUnload />
      {["checking", "submitting"].includes(status) ? (
        <TransmittingSpin
          role="status"
          aria-label="Preparing or sending results"
        />
      ) : canSubmit ? (
        <StyledSubmitDataButton
          type="button"
          onClick={handleClick}
          disabled={!canSubmit}
        >
          {btnTransferText}
        </StyledSubmitDataButton>
      ) : null}

      {message && <WarningDiv role="alert">{message}</WarningDiv>}

      {showAlternative && (
        <DownloadEmailFallback>
          <SubmitButtonEmail
            results={fallbackResults ?? frozenPayloadRef.current ?? results}
          />
        </DownloadEmailFallback>
      )}
    </>
  );
};

export default SubmitResultsButtonBaserow;

const StyledSubmitDataButton = styled.button`
  border-color: #2e6da4;
  color: white;
  font-size: 1.2em;
  font-weight: bold;
  padding: 0.25em 1em;
  border-radius: 3px;
  text-decoration: none;
  width: auto;
  height: 50px;
  justify-self: right;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 30px;
  margin-bottom: 20px;
  background-color: ${({ theme, active }) =>
    active ? theme.secondary : theme.primary};

  &:hover {
    background-color: ${({ theme }) => theme.secondary};
  }

  &:focus {
    background-color: ${({ theme }) => theme.focus};
  }
`;

const TransmittingSpin = styled.div`
  display: inline-block;
  width: 50px;
  height: 50px;
  margin-top: 30px;
  margin-bottom: 20px;
  border: 5px solid rgba(255, 255, 255, 0.3);
  border-radius: 50%;
  border-top-color: #337ab7;
  animation: spin 1s ease-in-out infinite;
  -webkit-animation: spin 1s ease-in-out infinite;

  @keyframes spin {
    to {
      -webkit-transform: rotate(360deg);
    }
  }
  @-webkit-keyframes spin {
    to {
      -webkit-transform: rotate(360deg);
    }
  }
`;

const WarningDiv = styled.div`
  display: flex;
  padding-top: 30px;
  justify-content: center;
  align-items: center;
  width: 70vw;
  height: fit-content;
  font-size: 1.2em;
  text-align: center;
  white-space: pre-wrap;
  background-color: #ffc067;
  padding: 5px;
  margin-bottom: 30px;
  border-radius: 10px;
  font-weight: bold;
`;

const DownloadEmailFallback = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  width: 70vw;
  height: fit-content;
  font-size: 0.8em;
  text-align: center;
  white-space: pre-wrap;
  background-color: #ffc067;
  margin-bottom: 30px;
  padding: 5px;
  border-radius: 10px;
  font-weight: bold;
`;
