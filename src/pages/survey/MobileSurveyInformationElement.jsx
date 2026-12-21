// ** opt. 2024-12-21 **

import { useEffect, useState } from "react";
import styled from "styled-components";

import useSettingsStore from "../../globalState/useSettingsStore";

import { renderHTML, plainText } from "./MobileSurveyQuestionFrame";
import {
  getPendingSurveyAnswer,
  getSurveyResults,
  questionKey,
  saveSurveyAnswer,
} from "../../utilities/surveyResultUtils";

export default function MobileSurveyInformationElement({ opts }) {
  const lang = useSettingsStore((state) => state.langObj);
  const key = questionKey(opts);
  const [error, setError] = useState(false);
  const save = () => setError(!saveSurveyAnswer(opts, "info. - na", "info. - na"));
  useEffect(() => {
    if (getPendingSurveyAnswer(opts) || getSurveyResults()?.[key] !== "info. - na") {
      setError(!saveSurveyAnswer(opts, "info. - na", "info. - na"));
    }
  }, [key]);
  return (
    <Container $background={opts.background}>
      {renderHTML(opts.options)}
      {error && (
        <div role="alert">
          {plainText(lang?.mobileSurveySaveError) || "Survey information could not be saved."}{" "}
          <button type="button" onClick={save}>
            {plainText(lang?.mobileSurveyRetry) || "Retry"}
          </button>
        </div>
      )}
    </Container>
  );
}
const Container = styled.div`
  box-sizing: border-box;
  width: 96%;
  max-width: 1300px;
  padding: 10px;
  margin-bottom: 12px;
  min-height: 50px;
  font-size: 14px;
  text-align: center;
  color: #222;
  background: ${({ $background }) => $background || "lightgray"};
  border-radius: 3px;
`;
