import styled from "styled-components";
import ReactHtmlParser from "html-react-parser";
import decodeHTML from "../../utilities/decodeHTML";
import useSettingsStore from "../../globalState/useSettingsStore";
import useStore from "../../globalState/useStore";
import MobileSubmitButtonEmail from "./MobileSubmitButtonEmail";
import useBaserowSubmission from "./useBaserowSubmission";

const getLangObj = (state) => state.langObj;
const getConfigObj = (state) => state.configObj;
const getSetTransmittingData = (state) => state.setTransmittingData;
const getSetCheckInternetConnection = (state) => state.setCheckInternetConnection;
const getSetDisplayGoodbyeMessage = (state) => state.setDisplayGoodbyeMessage;
const getSetDisplayBelowButtonText = (state) => state.setDisplayBelowButtonText;

export default function MobileSubmitButtonBaserow({ results, ids, setShowText }) {
  const lang = useSettingsStore(getLangObj);
  const config = useSettingsStore(getConfigObj);
  const setTransmittingData = useStore(getSetTransmittingData);
  const setCheckInternetConnection = useStore(getSetCheckInternetConnection);
  const setDisplayGoodbyeMessage = useStore(getSetDisplayGoodbyeMessage);
  const setDisplayBelowButtonText = useStore(getSetDisplayBelowButtonText);
  const { status, code, submit, payload } = useBaserowSubmission({
    results,
    ids,
    config,
    onSuccess: () => setDisplayGoodbyeMessage(true),
    onStatus: ({ status, code }) => {
      setTransmittingData(status === "submitting");
      setCheckInternetConnection(code === "offline" && status === "error");
      setDisplayBelowButtonText(status === "submitting");
      if (status === "fallback" || status === "uncertain") setShowText(false);
    },
  });
  const renderText = (value) => ReactHtmlParser(decodeHTML(value ?? "")) || "";
  const fallbackMessage2 = lang.fallbackMessage2 || "";

  const messages = {
    offline: ["submissionOffline", "Your device appears to be offline. Please reconnect and try again."],
    offlineExhausted: [
      "submissionOfflineExhausted",
      fallbackMessage2 ||
        "Your device still appears offline. No new upload was attempted. Please save your results using an alternative method.",
    ],
    busy: [
      "submissionBusy",
      "The results service is busy. Please wait a moment; if the transfer button is available, try again.",
    ],
    rejected: [
      "submissionRejected",
      "The results service rejected the upload. Please contact the researcher and save your results.",
    ],
    uncertain: [
      "submissionUncertain",
      "We could not confirm whether your upload reached the database. Please check with the researcher before sending again to avoid duplicate results.",
    ],
    configuration: [
      "submissionConfigurationError",
      "The submission configuration is incomplete. Please contact the researcher.",
    ],
    storage: [
      "submissionStorageError",
      "The submission status could not be verified or saved. Please contact the researcher before sending again.",
    ],
  };

  const message = messages[code];
  const warning = message
    ? renderText(lang[message[0]] ?? (code === "offline" ? lang.checkInternetMessage || message[1] : message[1]))
    : null;
  const canSubmit = status === "idle" || status === "error";
  const fallback = status === "fallback" || status === "uncertain";
  return (
    <>
      {["checking", "submitting"].includes(status) ? (
        <TransmittingSpin role="status" aria-label={lang.submissionSending || "Preparing or sending results"} />
      ) : canSubmit ? (
        <StyledButton type="button" onClick={submit}>
          {renderText(lang.btnTransfer)}
        </StyledButton>
      ) : null}
      {warning && <WarningDiv role="alert">{warning}</WarningDiv>}
      {fallback && (
        <DownloadEmailFallback>
          <MobileSubmitButtonEmail
            results={payload}
            participantRandomId={ids?.randomId}
            uncertain={status === "uncertain"}
          />
        </DownloadEmailFallback>
      )}
    </>
  );
}

const StyledButton = styled.button`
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
  background-color: ${({ theme, active }) => (active ? theme.secondary : theme.primary)};

  &:hover {
    background-color: ${({ theme }) => theme.secondary};
  }

  &:focus {
    background-color: ${({ theme }) => theme.focus};
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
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
  justify-content: center;
  align-items: center;
  box-sizing: border-box;
  width: min(92vw, 520px, 100%);
  height: fit-content;
  font-size: 0.95em;
  text-align: center;
  background-color: #ffc067;
  padding: 12px;
  margin-bottom: 16px;
  border-radius: 10px;
  font-weight: bold;
  overflow-wrap: anywhere;
`;

const DownloadEmailFallback = styled.div`
  box-sizing: border-box;
  width: min(92vw, 520px, 100%);
  min-width: 0;
  margin-bottom: 24px;
`;
