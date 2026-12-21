// ** opt. 2024-12-21 **

import styled from "styled-components";
import ReactHtmlParser from "html-react-parser";

import useSettingsStore from "../../globalState/useSettingsStore";

import decodeHTML from "../../utilities/decodeHTML";
import { isTrue } from "../../utilities/surveyResultUtils";

export const decodeText = (value) => (typeof value === "string" ? (decodeHTML(value) ?? "") : "");
export const renderHTML = (value) => ReactHtmlParser(decodeText(value)) || "";
export const plainText = (value) => {
  const el = document.createElement("div");
  el.innerHTML = decodeText(value);
  return el.textContent || "";
};

export default function QuestionFrame({ opts, check, answered, children, error, retry, titleId }) {
  const lang = useSettingsStore((state) => state.langObj);
  const invalid = isTrue(opts.required) && check === true && !answered;
  return (
    <Container $invalid={invalid} aria-labelledby={titleId} aria-invalid={invalid || undefined}>
      <TitleBar id={titleId}>{renderHTML(opts.label)}</TitleBar>
      {decodeText(opts.note).trim() !== "" && <NoteText>{renderHTML(opts.note)}</NoteText>}
      {children}
      {error && (
        <ErrorMessage role="alert">
          {plainText(lang?.mobileSurveySaveError) || "Your answer could not be saved. Please retry."}
          <button type="button" onClick={retry}>
            {plainText(lang?.mobileSurveyRetry) || "Retry"}
          </button>
        </ErrorMessage>
      )}
    </Container>
  );
}

const Container = styled.section`
  box-sizing: border-box;
  width: 96%;
  max-width: 1300px;
  min-width: 0;
  padding: 12px;
  margin: 0 0 12px;
  background-color: ${({ $invalid }) => ($invalid ? "rgba(253, 224, 71, .5)" : "whitesmoke")};
  outline: ${({ $invalid }) => ($invalid ? "3px dashed black" : "none")};
  outline-offset: -3px;
  color: #222;
  overflow-wrap: anywhere;
`;
const TitleBar = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 30px;
  padding: 6px;
  font-size: 12px;
  text-align: center;
  border-radius: 3px;
  background-color: lightgray;
`;
const NoteText = styled.div`
  margin: 5px 0;
  padding: 5px;
  min-height: 30px;
  font-size: 12px;
  text-align: center;
`;
const ErrorMessage = styled.div`
  margin-top: 8px;
  color: #9b1717;
  font-size: 14px;
  button {
    margin-left: 8px;
    min-height: 36px;
  }
`;
export const Input = styled.input`
  box-sizing: border-box;
  display: block;
  width: 100%;
  min-height: 40px;
  font-size: 16px;
  background: white;
  color: #222;
  border: 2px solid lightgray;
  border-radius: 3px;
  padding: 5px;
  &:disabled {
    background: #eee;
  }
`;
export const TextArea = styled.textarea`
  box-sizing: border-box;
  display: block;
  width: 100%;
  min-height: 120px;
  font-size: 16px;
  background: white;
  color: #222;
  border: 2px solid lightgray;
  border-radius: 3px;
  padding: 5px;
  resize: vertical;
`;
export const ChoicePanel = styled.div`
  box-sizing: border-box;
  padding: 8px;
  background: white;
  border: 2px solid lightgray;
  border-radius: 3px;
  font-size: 14px;
`;
