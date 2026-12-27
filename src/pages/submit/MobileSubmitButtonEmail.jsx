import { useMemo, useRef, useState } from "react";
import styled, { css } from "styled-components";
import ReactHtmlParser from "html-react-parser";
import decodeHTML from "../../utilities/decodeHTML";
import useSettingsStore from "../../globalState/useSettingsStore";
import CopyToClipboardButton from "./CopyToClipboardButton";
import { downloadText, formatSubmissionResults } from "./submissionUtilities";
import { buildRecoveryEmail, recoveryFilename, supportsFileShare } from "./mobileRecoveryUtilities";

const getLangObj = (state) => state.langObj;
const getConfigObj = (state) => state.configObj;

export default function MobileSubmitButtonEmail({ results, participantRandomId, uncertain = false }) {
  const lang = useSettingsStore(getLangObj);
  const config = useSettingsStore(getConfigObj);
  const [shareStatus, setShareStatus] = useState("");
  const [downloadStatus, setDownloadStatus] = useState("");
  const [openedDraft, setOpenedDraft] = useState(false);
  const shareLock = useRef(false);
  const downloadLock = useRef(false);
  const renderText = (value) => ReactHtmlParser(decodeHTML(value ?? "")) || "";

  const filename = recoveryFilename(participantRandomId);
  const recovery = useMemo(() => {
    // Use exactly the legacy clipboard format for email bodies and copying,
    // and the legacy download format for both sharing and downloading files.
    let copyText = "";
    let fileText = "";
    if (results != null) {
      try {
        copyText = formatSubmissionResults(results, " * ", true);
      } catch {
        /* other options remain available */
      }
      try {
        fileText = formatSubmissionResults(results);
      } catch {
        /* other options remain available */
      }
    }
    if (typeof copyText !== "string") copyText = "";
    if (typeof fileText !== "string") fileText = "";

    let file = null;
    if (fileText && typeof File === "function") {
      try {
        file = new File([fileText], filename, { type: "text/plain" });
      } catch {
        /* downloads and copying remain available */
      }
    }
    return { copyText, fileText, file };
  }, [results, filename]);

  const email = buildRecoveryEmail(config.emailAddress, config.emailSubjectLine, recovery.copyText);
  const canShare = supportsFileShare(recovery.file);
  const canDownload = Boolean(recovery.fileText);
  const canCopy = Boolean(recovery.copyText);
  const hasResults = canCopy || canDownload;

  const handleShare = async () => {
    if (shareLock.current || !supportsFileShare(recovery.file)) return;
    shareLock.current = true;
    setShareStatus("sharing");
    try {
      // Invoke before any await/async preparation so iOS retains activation.
      await navigator.share({ files: [recovery.file] });
      setShareStatus("returned");
    } catch (error) {
      setShareStatus(error?.name === "AbortError" ? "" : "error");
    } finally {
      shareLock.current = false;
    }
  };

  const handleDownload = async () => {
    if (!canDownload || downloadLock.current) return;
    downloadLock.current = true;
    setDownloadStatus("downloading");
    try {
      await downloadText(recovery.fileText, filename);
      setDownloadStatus("requested");
    } catch {
      setDownloadStatus("error");
    } finally {
      downloadLock.current = false;
    }
  };

  const researcherAddress = email.address ? (
    <AddressBox $insideShare={canShare}>
      <MethodLabel>{renderText(lang.alternativeMethod1)}</MethodLabel>
      <AddressValue>{email.address}</AddressValue>
      <ClipboardControl>
        <CopyToClipboardButton
          type="text"
          content={email.address}
          compact={!canShare}
          text={lang.recoveryShareStep1 || "Step 1: Copy email address"}
          successText={lang.recoveryEmailCopied}
        />
      </ClipboardControl>
    </AddressBox>
  ) : null;

  // None of the recovery actions confirms delivery. Do not set the goodbye
  // state or disable the parent's refresh/navigation protection.
  return (
    <PageContainer>
      <Heading>{renderText(uncertain ? lang.submissionUncertainHeading : lang.unableToConnect)}</Heading>

      {uncertain ? (
        <Notice role="alert">{renderText(lang.recoveryUncertainNotice)}</Notice>
      ) : (
        <Paragraph>{renderText(lang.recoveryIntro)}</Paragraph>
      )}

      {!hasResults ? (
        <Notice role="alert">{renderText(lang.recoveryNoResults)}</Notice>
      ) : (
        <Actions>
          {canDownload && (
            <DownloadGroup>
              <ActionButton type="button" onClick={handleDownload} disabled={downloadStatus === "downloading"}>
                {renderText(lang.mobileDownloadResultsButtonText)}
              </ActionButton>
              {downloadStatus === "requested" && (
                <Helper role="status">{renderText(lang.recoveryDownloadRequested)}</Helper>
              )}
              {downloadStatus === "error" && <Notice role="alert">{renderText(lang.downloadRecoveryError)}</Notice>}
            </DownloadGroup>
          )}

          {email.prefilledHref && (
            <ActionGroup>
              <EmailButton href={email.prefilledHref} onClick={() => setOpenedDraft(true)}>
                {renderText(lang.recoverySendEmail)}
              </EmailButton>
              <Helper>{renderText(lang.recoveryPrefilledEmailHint)}</Helper>
            </ActionGroup>
          )}

          {canShare && (
            <ShareGroup>
              {researcherAddress}
              <ActionButton type="button" onClick={handleShare} disabled={shareStatus === "sharing"}>
                {renderText(email.address ? lang.recoveryShareStep2 : lang.recoveryShareFile)}
              </ActionButton>
              <Helper>{renderText(email.address ? lang.recoveryShareStepsHint : lang.recoveryShareHint)}</Helper>
              {shareStatus === "returned" && <Helper role="status">{renderText(lang.recoveryShareReturned)}</Helper>}
              {shareStatus === "error" && <Notice role="alert">{renderText(lang.recoveryShareError)}</Notice>}
            </ShareGroup>
          )}

          {canCopy && (
            <CopyGroup>
              <ActionGroup>
                <MethodLabel>{renderText(lang.alternativeMethod2)}</MethodLabel>

                <ClipboardControl>
                  <CopyToClipboardButton
                    type="text"
                    content={recovery.copyText}
                    text={lang.mobileClipboardResults}
                    successText={lang.recoveryResultsCopied}
                  />
                </ClipboardControl>
              </ActionGroup>

              {email.href && !email.prefilledHref && (
                <ActionGroup>
                  <EmailButton href={email.href} onClick={() => setOpenedDraft(true)}>
                    {renderText(lang.recoveryOpenEmail)}
                  </EmailButton>
                  <Helper>{renderText(lang.recoveryPasteHint)}</Helper>
                </ActionGroup>
              )}
            </CopyGroup>
          )}

          {openedDraft && <Helper role="status">{renderText(lang.recoveryEmailOpened)}</Helper>}
        </Actions>
      )}

      {!canShare && researcherAddress}
      {!email.address && <Notice role="alert">{renderText(lang.invalidResearcherEmail)}</Notice>}

      {email.address && !email.href && hasResults && (
        <Notice role="alert">{renderText(lang.recoveryEmailUnavailable)}</Notice>
      )}

      <Footer>{renderText(lang.recoveryKeepPageOpen)}</Footer>
    </PageContainer>
  );
}

// Shared visual tokens are scoped to this recovery screen.
const buttonStyles = css`
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  height: 64px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0;
  padding: 8px 12px;
  appearance: none;
  -webkit-appearance: none;
  border: 1px solid var(--recovery-accent);
  border-radius: 8px;
  background: var(--recovery-accent);
  color: #fff;
  font: inherit;
  font-size: 1em;
  font-weight: 600;
  line-height: 1.3;
  text-align: center;
  text-decoration: none;
  white-space: normal;
  overflow-wrap: anywhere;
  cursor: pointer;
  transition:
    background-color 120ms ease,
    filter 120ms ease;

  @media (hover: hover) and (pointer: fine) {
    &:hover:not(:disabled) {
      filter: brightness(0.96);
    }
  }

  &:active:not(:disabled) {
    filter: brightness(0.92);
  }

  &:focus-visible {
    outline: 2px solid var(--recovery-accent);
    outline-offset: 3px;
  }

  &:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const ActionButton = styled.button`
  ${buttonStyles}
`;

const EmailButton = styled.a`
  ${buttonStyles}

  /* Avoid browser default visited-link colors in email actions. */
  &:visited {
    color: #fff;
  }
`;

const PageContainer = styled.section`
  --recovery-accent: ${({ theme }) => theme?.primary || "#285e91"};
  --recovery-ink: #182331;
  --recovery-muted: #475569;
  --recovery-border: #dce2e9;
  --recovery-panel: #f7f9fc;

  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 14px;
  width: 100%;
  max-width: 520px;
  min-width: 0;
  margin-inline: auto;
  padding: clamp(12px, 3.5vw, 20px);
  background: #fff;
  color: var(--recovery-ink);
  border: 1px solid var(--recovery-border);
  border-radius: 12px;
  font-size: 16px;
  font-weight: 400;
  line-height: 1.5;
  text-align: left;
  overflow-wrap: anywhere;

  & *,
  & *::before,
  & *::after {
    box-sizing: border-box;
  }

  @media (max-width: 360px) {
    gap: 12px;
    padding: 10px;
  }
`;

const Heading = styled.h2`
  margin: 0;
  color: var(--recovery-ink);
  font-size: clamp(1.2rem, 4.5vw, 1.4rem);
  font-weight: 700;
  line-height: 1.25;
  letter-spacing: -0.015em;
  text-wrap: balance;
`;

const Paragraph = styled.p`
  margin: 0;
  color: var(--recovery-muted);
  font-size: 0.9375em;
  line-height: 1.5;
`;

const stackStyles = css`
  display: flex;
  flex-direction: column;
  align-items: stretch;
  min-width: 0;
`;

const Actions = styled.div`
  ${stackStyles}
  gap: 14px;
`;

const ActionGroup = styled.div`
  ${stackStyles}
  gap: 8px;
`;

const DownloadGroup = styled(ActionGroup)`
  padding-bottom: 14px;
  border-bottom: 1px solid var(--recovery-border);
`;

const panelStyles = css`
  ${stackStyles}
  gap: 12px;
  padding: 12px;
  background: var(--recovery-panel);
  border: 1px solid var(--recovery-border);
  border-radius: 10px;

  @media (max-width: 360px) {
    gap: 10px;
    padding: 10px;
  }
`;

const ShareGroup = styled.div`
  ${panelStyles}
`;

const CopyGroup = styled.div`
  ${panelStyles}
`;

const ClipboardControl = styled.div`
  min-width: 0;
  width: 100%;

  /* Match the shared clipboard component to the local action buttons without
     changing its appearance on other screens or affecting its click logic. */
  && button {
    ${buttonStyles}
  }

  && [role="status"] {
    color: #166534;
    background: #ecfdf3;
    border: 1px solid #bbebcd;
    border-radius: 6px;
    padding: 8px 10px;
    font-size: 0.875em;
  }

  && [role="alert"] {
    color: #854d0e;
    font-size: 0.875em;
  }

  && textarea {
    max-width: 100%;
    font-size: 16px;
  }
`;

const Helper = styled.div`
  color: var(--recovery-muted);
  font-size: 0.875em;
  line-height: 1.5;

  &[role="status"] {
    padding: 8px 10px;
    background: #eef4fa;
    border-radius: 6px;
    color: #304b66;
  }
`;

const Notice = styled.div`
  padding: 10px 12px;
  background: #fff7e6;
  color: #783d08;
  border: 1px solid #f0d39d;
  border-radius: 8px;
  font-size: 0.875em;
  line-height: 1.5;
`;

const AddressBox = styled.div`
  ${stackStyles}
  gap: 8px;
  ${({ $insideShare }) => !$insideShare && panelStyles}
`;

const MethodLabel = styled.div`
  margin: 0;
  color: var(--recovery-ink);
  font-size: 1em;
  font-weight: 700;
  line-height: 1.35;
`;

const AddressValue = styled.div`
  min-width: 0;
  padding: 8px 10px;
  background: #fff;
  border: 1px solid var(--recovery-border);
  border-radius: 6px;
  color: var(--recovery-ink);
  font-size: 0.9375em;
  line-height: 1.4;
  user-select: text;
  -webkit-user-select: text;
  overflow-wrap: anywhere;
`;

const Footer = styled.p`
  margin: 0;
  padding-top: 12px;
  border-top: 1px solid var(--recovery-border);
  color: var(--recovery-muted);
  font-size: 0.875em;
  line-height: 1.5;
`;
