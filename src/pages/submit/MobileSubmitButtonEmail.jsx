import { useState } from "react";
import styled from "styled-components";
import ReactHtmlParser from "html-react-parser";
import decodeHTML from "../../utilities/decodeHTML";
import useSettingsStore from "../../globalState/useSettingsStore";
import CopyToClipboardButton from "./CopyToClipboardButton";
import { downloadText, formatSubmissionResults } from "./submissionUtilities";

const getLangObj = state => state.langObj;
const getConfigObj = state => state.configObj;

export default function MobileSubmitButtonEmail({ results, participantRandomId, uncertain = false }) {
  const lang = useSettingsStore(getLangObj);
  const config = useSettingsStore(getConfigObj);
  const [openedEmail, setOpenedEmail] = useState(false);
  const [downloadFailed, setDownloadFailed] = useState(false);
  const renderText = value => ReactHtmlParser(decodeHTML(value ?? "")) || "";
  const address = typeof config.emailAddress === "string" ? config.emailAddress.trim() : "";
  // This config is intended to contain a single researcher email address.
  const validEmail = /^[^\s@?&#,;]+@[^\s@?&#,;]+\.[^\s@?&#,;]+$/.test(address);
  const href = validEmail
    ? `mailto:${encodeURIComponent(address).replace(/%40/g, "@")}?subject=${encodeURIComponent(config.emailSubjectLine ?? "")}`
    : undefined;
  const handleDownload = () => {
    try {
      const safeId = String(participantRandomId || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 60);
      downloadText(formatSubmissionResults(results), `my_Q-sort_results${safeId ? "_" + safeId : ""}.txt`);
      setDownloadFailed(false);
    } catch { setDownloadFailed(true); }
  };

  // Copy/opening a draft/download does not confirm successful delivery.
  // Leave the parent's refresh protection enabled.
  return (
    <PageContainer>
      <UnableText>{renderText(uncertain ? lang.submissionUncertainHeading || "Upload not confirmed" : lang.unableToConnect)}</UnableText>
      <FailText2Div>{renderText(lang.submitFailMessage2)}</FailText2Div>
      <CopyToClipboardButton type="results" content={results} text={lang.clipboardResults} />
      {renderText(openedEmail ? lang.defaultEmailClientFail : lang.submitFailMessage)}
      {validEmail ? (
        <StyledEmailButton href={href} onClick={() => setOpenedEmail(true)}>
          {renderText(lang.btnTransferEmail)}
        </StyledEmailButton>
      ) : <FailText2Div role="alert">{renderText(lang.invalidResearcherEmail || "No valid researcher email address is configured. Please save your results.")}</FailText2Div>}
      <FailText2Div>{renderText(lang.submitFailMessage3)}</FailText2Div>
      <DownloadResultsButton type="button" onClick={handleDownload}>
        {renderText(lang.downloadResultsButtonText)}
      </DownloadResultsButton>
      {downloadFailed && <FailText2Div role="alert">{renderText(lang.downloadRecoveryError || "Unable to download results. Please use the copy option.")}</FailText2Div>}
    </PageContainer>
  );
}

const StyledEmailButton = styled.a`
  display: flex;
  border-color: #2e6da4;
  color: white;
  font-size: 1.2em;
  font-weight: bold;
  padding: 0.25em 1em;
  border-radius: 3px;
  text-decoration: none;
  width: auto;
  min-height: 50px;
  align-items: center;
  justify-content: center;
  margin-top: 30px;
  background-color: ${({ theme, active }) =>
    active ? theme.secondary : theme.primary};
  &:hover {
    background-color: ${({ theme }) => theme.secondary};
  }
  &:focus {
    background-color: ${({ theme }) => theme.focus};
  }
`;

const UnableText = styled.div`
  text-align: center;
  width: 90%;
  font-weight: bold;
  font-size: 1.4em;
  margin-bottom: 0.5em;
  margin-top: 0.5em;
`;

const FailText2Div = styled.div`
  margin-top: 10px;
  text-align: center;
  width: 90%;
`;

const DownloadResultsButton = styled.button`
  border-color: #2e6da4;
  color: white;
  font-size: 1.2em;
  font-weight: bold;
  padding: 0.25em 1em;
  border-radius: 3px;
  text-decoration: none;
  width: min(220px, 100%);
  min-height: 50px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 30px;
  margin-bottom: 50px;
  background-color: ${({ theme }) => theme.primary};
  &:hover {
    background-color: ${({ theme }) => theme.secondary};
  }
`;

const PageContainer = styled.div`
  display: flex;
  flex-direction: column;
  font-size: 1.4em;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  width: 100%;
  overflow-wrap: anywhere;
`;

