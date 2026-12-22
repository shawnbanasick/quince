import { useState, useRef, useEffect } from "react";
import styled from "styled-components";
import ReactHtmlParser from "html-react-parser";
import decodeHTML from "../../utilities/decodeHTML";
import useSettingsStore from "../../globalState/useSettingsStore";
import { formatSubmissionResults } from "./submissionUtilities";
import { copyWithLegacyTextarea } from "./mobileRecoveryUtilities";

const getLangObj = state => state.langObj;

export default function CopyToClipboardButton({
  type, content, text, compact = false, successText, disabled = false,
}) {
  const lang = useSettingsStore(getLangObj);
  const [result, setResult] = useState("");
  const [busy, setBusy] = useState(false);
  const manualRef = useRef(null);
  const mounted = useRef(false);
  const lock = useRef(false);
  // If the modern API rejects, the next tap tries the legacy path while
  // the user gesture is still active, instead of after an async rejection.
  const preferLegacy = useRef(false);
  const renderText = value => ReactHtmlParser(decodeHTML(value ?? "")) || "";
  const formatted = type === "results"
    ? formatSubmissionResults(content, " * ", true)
    : String(content ?? "");

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const handleClick = async () => {
    if (lock.current || disabled || !formatted) return;
    lock.current = true;
    setBusy(true);
    setResult("");

    let copied = false;
    try {
      if (preferLegacy.current) {
        copied = copyWithLegacyTextarea(formatted);
      }

      if (!copied && typeof navigator.clipboard?.writeText === "function") {
        try {
          // No await or asynchronous preparation BEFORE this call.
          await navigator.clipboard.writeText(formatted);
          copied = true;
          preferLegacy.current = false;
        } catch {
          preferLegacy.current = true;
          copied = copyWithLegacyTextarea(formatted);
        }
      } else if (!copied && !preferLegacy.current) {
        copied = copyWithLegacyTextarea(formatted);
      }
    } catch {
      preferLegacy.current = true;
      copied = copyWithLegacyTextarea(formatted);
    } finally {
      lock.current = false;
      if (mounted.current) {
        setResult(copied ? "success" : "error");
        setBusy(false);
      }
    }
  };

  const selectAll = () => {
    const field = manualRef.current;
    if (!field) return;
    field.focus();
    field.select();
    field.setSelectionRange(0, field.value.length);
  };

  return (
    <ContainerDiv>
      <StyledButton
        type="button"
        $compact={compact}
        disabled={busy || disabled || !formatted}
        onClick={handleClick}
      >
        {renderText(busy ? lang.copyingText || "Copying…" : text || lang.clipboardResults || "Copy")}
      </StyledButton>
      {result === "success" && (
        <MessageDiv role="status">
          {renderText(successText || lang.copiedText || "Copied to clipboard.")}
        </MessageDiv>
      )}
      {result === "error" && (
        <ManualBox>
          <MessageDiv role="alert">
            {renderText(lang.automaticCopyFailed || "Automatic copying was blocked. Try copying again, or select the text below and use your device's Copy command.")}
          </MessageDiv>
          <label>
            <span>{renderText(lang.manualCopyResults || "Text to copy")}</span>
            <ManualCopy
              ref={manualRef}
              readOnly
              value={formatted}
              rows={compact ? 2 : 5}
            />
          </label>
          <StyledButton type="button" $compact onClick={selectAll}>
            {renderText(lang.selectAllCopyText || "Select all")}
          </StyledButton>
        </ManualBox>
      )}
    </ContainerDiv>
  );
}

const StyledButton = styled.button`
  box-sizing: border-box;
  border: 1px solid ${({ theme }) => theme.primary};
  color: ${({ theme }) => theme.primary};
  background: white;
  font: inherit;
  font-weight: 600;
  padding: 0.65em 0.85em;
  border-radius: 6px;
  width: 100%;
  min-height: ${({ $compact }) => ($compact ? "44px" : "50px")};
  text-align: center;
  overflow-wrap: anywhere;
  cursor: pointer;
  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.primary};
    outline-offset: 2px;
  }
  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
`;

const ContainerDiv = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
  min-width: 0;
`;

const MessageDiv = styled.div`
  font-size: 0.95em;
  line-height: 1.4;
  overflow-wrap: anywhere;
`;

const ManualBox = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  text-align: left;
`;

const ManualCopy = styled.textarea`
  box-sizing: border-box;
  display: block;
  width: 100%;
  max-width: 100%;
  margin-top: 6px;
  user-select: text;
  -webkit-user-select: text;
  font-size: 16px;
  color: #202124;
  background: white;
  border: 1px solid #a0a0a0;
  border-radius: 4px;
  padding: 8px;
`;
