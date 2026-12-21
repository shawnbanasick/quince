import styled from "styled-components";
import ReactHtmlParser from "html-react-parser";
import decodeHTML from "../decodeHTML";
import useSettingsStore from "../../globalState/useSettingsStore";
import { isTrue } from "../surveyResultUtils";

export const decodeText = (value) => typeof value === "string" ? decodeHTML(value) ?? "" : "";
export const renderHTML = (value) => ReactHtmlParser(decodeText(value)) || "";
export const plainText = (value) => {
  const el = document.createElement("div");
  el.innerHTML = decodeText(value);
  return el.textContent || "";
};

export default function QuestionFrame({ opts, desktop = false, check, answered, children, error, retry, titleId }) {
  const lang = useSettingsStore((state) => state.langObj);
  const invalid = isTrue(opts.required) && check === true && !answered;
  return (
    <Container $desktop={desktop} $invalid={invalid} aria-labelledby={titleId} aria-invalid={invalid || undefined}>
      <TitleBar $desktop={desktop} id={titleId}>{renderHTML(opts.label)}</TitleBar>
      {decodeText(opts.note).trim() !== "" && <NoteText $desktop={desktop}>{renderHTML(opts.note)}</NoteText>}
      {children}
      {error && (
        <ErrorMessage role="alert">
          {plainText(lang?.surveySaveError ?? lang?.mobileSurveySaveError) || "Your answer could not be saved. Please retry."}
          <button type="button" onClick={retry}>{plainText(lang?.surveyRetry ?? lang?.mobileSurveyRetry) || "Retry"}</button>
        </ErrorMessage>
      )}
    </Container>
  );
}

const Container = styled.section`
  box-sizing: border-box;
  width: ${({ $desktop }) => $desktop ? "90%" : "96%"};
  max-width: 1300px;
  min-width: 0;
  padding: ${({ $desktop }) => $desktop ? "20px" : "12px"};
  margin: ${({ $desktop }) => $desktop ? "0 auto" : "0 0 12px"};
  background-color: ${({ $invalid }) => $invalid ? "rgba(253, 224, 71, .5)" : "whitesmoke"};
  outline: ${({ $invalid }) => $invalid ? "3px dashed black" : "none"};
  outline-offset: -3px;
  color: #222;
  overflow-wrap: anywhere;
`;
const TitleBar = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: ${({ $desktop }) => $desktop ? "50px" : "30px"};
  padding: 6px;
  font-size: ${({ $desktop }) => $desktop ? "18px" : "12px"};
  text-align: center;
  border-radius: 3px;
  background-color: lightgray;
`;
const NoteText = styled.div`
  margin: 5px 0;
  padding: 5px;
  min-height: ${({ $desktop }) => $desktop ? "50px" : "30px"};
  font-size: ${({ $desktop }) => $desktop ? "16px" : "12px"};
  text-align: center;
`;
const ErrorMessage = styled.div`
  margin-top: 8px;
  color: #9b1717;
  font-size: 14px;
  button { margin-left: 8px; min-height: 36px; }
`;
export const Input = styled.input`
  box-sizing: border-box;
  display: block;
  width: 100%;
  min-height: ${({ $desktop }) => $desktop ? "50px" : "40px"};
  font-size: ${({ $desktop }) => $desktop ? "18px" : "16px"};
  background: white;
  color: #222;
  border: 2px solid lightgray;
  border-radius: 3px;
  padding: 5px;
  &:disabled { background: #eee; }
`;
export const TextArea = styled.textarea`
  box-sizing: border-box;
  display: block;
  width: 100%;
  min-height: ${({ $desktop }) => $desktop ? "150px" : "120px"};
  font-size: ${({ $desktop }) => $desktop ? "18px" : "16px"};
  background: white;
  color: #222;
  border: 2px solid lightgray;
  border-radius: 3px;
  padding: 5px;
  resize: vertical;
`;
export const ChoicePanel = styled.div`
  box-sizing: border-box;
  padding: ${({ $desktop }) => $desktop ? "20px" : "8px"};
  background: white;
  border: 2px solid lightgray;
  border-radius: 3px;
  font-size: ${({ $desktop }) => $desktop ? "16px" : "14px"};
`;
