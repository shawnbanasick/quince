import { useEffect, useRef } from "react";
import styled from "styled-components";
import SurveyTextElement from "./SurveyTextElement";
import SurveyTextAreaElement from "./SurveyTextAreaElement";
import SurveyRadioElement from "./SurveyRadioElement";
import SurveyDropdownElement from "./SurveyDropdownElement";
import SurveyCheckboxElement from "./SurveyCheckboxElement";
import SurveyRating2Element from "./SurveyRating2Element";
import SurveyRating5Element from "./SurveyRating5Element";
import SurveyRating7Element from "./SurveyRating7Element";
import SurveyRating10Element from "./SurveyRating10Element";
import SurveyLikertElement from "./SurveyLikertElement";
import SurveyInformationElement from "./SurveyInformationElement";
import calculateTimeOnPage from "../../utilities/calculateTimeOnPage";
import AnswerAllSurveyQuestionsModal from "./AnswerAllSurveyQuestionsModal";
import SurveyHelpModal from "./SurveyHelpModal";
import useSettingsStore from "../../globalState/useSettingsStore";
import useStore from "../../globalState/useStore";
import PromptUnload from "../../utilities/PromptUnload";
import { renderHTML } from "../../utilities/survey/SurveyQuestionFrame";
import { questionKey, REQUIRED_UNANSWERED } from "../../utilities/surveyResultUtils";

const QUESTION_COMPONENTS = {
  text: SurveyTextElement,
  textarea: SurveyTextAreaElement,
  radio: SurveyRadioElement,
  select: SurveyDropdownElement,
  checkbox: SurveyCheckboxElement,
  rating2: SurveyRating2Element,
  rating5: SurveyRating5Element,
  rating7: SurveyRating7Element,
  rating10: SurveyRating10Element,
  likert: SurveyLikertElement,
  information: SurveyInformationElement,
};

export default function SurveyPage() {
  const config = useSettingsStore((state) => state.configObj);
  const lang = useSettingsStore((state) => state.langObj);
  const questions = useSettingsStore((state) => state.surveyQuestionObjArray);
  const setCurrentPage = useStore((state) => state.setCurrentPage);
  const check = useStore((state) => state.checkRequiredQuestionsComplete);
  const setDisplayNextButton = useStore((state) => state.setDisplayNextButton);
  const startTimeRef = useRef(null);

  // Landing owns session initialization; revisiting this page must not clear answers.
  useEffect(() => {
    startTimeRef.current = Date.now();
    setCurrentPage("survey");
    setDisplayNextButton(true);
    try {
      localStorage.setItem("currentPage", "survey");
    } catch (error) {
      console.error("Unable to persist survey page", error);
    }
    return () => calculateTimeOnPage(startTimeRef.current, "surveyPage", "surveyPage");
  }, [setCurrentPage, setDisplayNextButton]);

  const visibleQuestions = Array.isArray(questions)
    ? questions.filter((question) => question &&
        Object.prototype.hasOwnProperty.call(QUESTION_COMPONENTS, question.type))
    : [];

  return (
    <>
      <PromptUnload />
      <SurveyHelpModal />
      <AnswerAllSurveyQuestionsModal />
      <SortTitleBar $background={config?.headerBarColor}>
        {renderHTML(lang?.surveyHeader)}
      </SortTitleBar>
      <Container>
        {visibleQuestions.length === 0
          ? <NoQuestionsDiv>{renderHTML(lang?.surveyNoQuestions ?? lang?.mobileSurveyNoQuestions) || "No questions added."}</NoQuestionsDiv>
          : visibleQuestions.map((question) => {
              const Component = QUESTION_COMPONENTS[question.type];
              const key = questionKey(question);
              const opts = question.type !== "information" &&
                config?.requiredAnswersObj?.[key] === REQUIRED_UNANSWERED
                  ? { ...question, required: true }
                  : question;
              return <Component key={key} check={check} opts={opts} />;
            })}
      </Container>
    </>
  );
}

const Container = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  padding-bottom: 150px;
`;
const SortTitleBar = styled.div`
  box-sizing: border-box;
  width: 100%;
  padding: 5px 1.5vw;
  min-height: 50px;
  background-color: ${({ $background }) => $background};
  display: flex;
  justify-content: center;
  align-items: center;
  color: white;
  font-weight: bold;
  font-size: 28px;
  text-align: center;
  overflow-wrap: anywhere;
  position: sticky;
  top: 0;
  z-index: 10;
`;
const NoQuestionsDiv = styled.div`
  margin-top: 50px;
  font-size: 24px;
  font-weight: bold;
`;
