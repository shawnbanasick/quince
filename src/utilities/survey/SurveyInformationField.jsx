import { useEffect, useState } from "react";
import styled from "styled-components";
import useSettingsStore from "../../globalState/useSettingsStore";
import { renderHTML, plainText } from "./SurveyQuestionFrame";
import { getPendingSurveyAnswer, getSurveyResults, questionKey, saveSurveyAnswer } from "../surveyResultUtils";

export default function SurveyInformationField({ opts, desktop = false }) {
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
    <Container $desktop={desktop} $background={opts.background}>
      {renderHTML(opts.options)}
      {error && <div role="alert">{plainText(lang?.surveySaveError ?? lang?.mobileSurveySaveError) || "Survey information could not be saved."} <button type="button" onClick={save}>{plainText(lang?.surveyRetry ?? lang?.mobileSurveyRetry) || "Retry"}</button></div>}
    </Container>
  );
}
const Container = styled.div`
  box-sizing: border-box;
  width: ${({ $desktop }) => $desktop ? "90%" : "96%"};
  max-width: 1300px;
  padding: ${({ $desktop }) => $desktop ? "20px" : "10px"};
  margin-bottom: ${({ $desktop }) => $desktop ? "0" : "12px"};
  min-height: 50px;
  font-size: ${({ $desktop }) => $desktop ? "18px" : "14px"};
  text-align: center;
  color: #222;
  background: ${({ $background }) => $background || "lightgray"};
  border-radius: 3px;
`;
