import { useState, useRef, useEffect } from "react";
import styled from "styled-components";
import ReactHtmlParser from "html-react-parser";
import decodeHTML from "../../utilities/decodeHTML";
import useSettingsStore from "../../globalState/useSettingsStore";
import { formatSubmissionResults } from "./submissionUtilities";

const getLangObj = state => state.langObj;

export default function CopyToClipboardButton({ type, content, text }) {
  const lang = useSettingsStore(getLangObj);
  const [result, setResult] = useState("");
  const [manual, setManual] = useState(false);
  const timeoutRef = useRef(null);
  const mounted = useRef(false);
  const lock = useRef(false);
  const renderText = value => ReactHtmlParser(decodeHTML(value ?? "")) || "";
  const formatted = type === "results"
    ? formatSubmissionResults(content, " * ", true)
    : String(content ?? "");

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      clearTimeout(timeoutRef.current);
    };
  }, []);

  const handleClick = async () => {
    if (lock.current) return;
    lock.current = true;
    clearTimeout(timeoutRef.current);
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard API unavailable.");
      await navigator.clipboard.writeText(formatted);
      if (!mounted.current) return;
      setResult("success");
      setManual(false);
    } catch {
      if (!mounted.current) return;
      setResult("error");
      setManual(true);
    } finally {
      lock.current = false;
      if (mounted.current) timeoutRef.current = setTimeout(() => {
        setResult("");
        timeoutRef.current = null;
      }, 3000);
    }
  };

  return (
    <ContainerDiv>
      <StyledButton type="button" onClick={handleClick}>{text}</StyledButton>
      <MessageDiv aria-live="polite">
        {result === "success" && renderText(lang.copiedText)}
        {result === "error" && renderText(lang.copyTextError)}
      </MessageDiv>
      {manual && (
        <>
          <label htmlFor="manual-copy-results">{renderText(lang.manualCopyResults || "Select and copy these results manually.")}</label>
          <ManualCopy id="manual-copy-results" readOnly value={formatted} rows={5} onFocus={event => event.target.select()} />
        </>
      )}
    </ContainerDiv>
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
  height: 70px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 5px;
  margin-bottom: 5px;
  background-color: ${({ theme }) => theme.primary};
  &:hover {
    background-color: ${({ theme }) => theme.secondary};
  }
`;

const ContainerDiv = styled.div`
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  width: 100%;
  height: 100%;
  /* border: 1px solid #2e6da4; */
`;

const MessageDiv = styled.div`
  font-size: 1.5em;
  font-weight: bold;
  min-height: 50px;
  max-width: 100%;
  /* border: 1px solid #2e6da4; */
`;

const ManualCopy = styled.textarea`
  box-sizing: border-box;
  max-width: 100%;
  width: 100%;
  user-select: text;
  font-size: 16px;
`;
