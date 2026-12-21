// ** opt. 2024-12-21 **

import { useEffect, useRef } from "react";
import styled from "styled-components";

import useStore from "../../globalState/useStore";
import useSettingsStore from "../../globalState/useSettingsStore";

import SurveyTextElement from "./MobileSurveyTextElement";
import SurveyTextAreaElement from "./MobileSurveyTextAreaElement";
import SurveyRadioElement from "./MobileSurveyRadioElement";
import SurveyDropdownElement from "./MobileSurveyDropdownElement";
import SurveyCheckboxElement from "./MobileSurveyCheckboxElement";
import SurveyRating2Element from "./MobileSurveyRating2Element";
import SurveyRating5Element from "./MobileSurveyRating5Element";
import SurveyRating7Element from "./MobileSurveyRating7Element";
import SurveyRating10Element from "./MobileSurveyRating10Element";
import SurveyLikertElement from "./MobileSurveyLikertElement";
import SurveyInformationElement from "./MobileSurveyInformationElement";
import HelpSymbol from "../../assets/helpSymbol.svg?react";
import MobileModal from "../../utilities/MobileModal";
import MobileSurveyHelpModal from "./MobileSurveyHelpModal";
import { renderHTML, plainText } from "./MobileSurveyQuestionFrame";

import calculateTimeOnPage from "../../utilities/calculateTimeOnPage";
import useScreenOrientation from "../../utilities/useScreenOrientation";
import { isRecord, readJSON, questionKey } from "../../utilities/surveyResultUtils";

const QUESTION_COMPONENTS = {
  text: SurveyTextElement,
  textarea: SurveyTextAreaElement,
  radio: SurveyRadioElement,
  checkbox: SurveyCheckboxElement,
  select: SurveyDropdownElement,
  likert: SurveyLikertElement,
  rating2: SurveyRating2Element,
  rating5: SurveyRating5Element,
  rating7: SurveyRating7Element,
  rating10: SurveyRating10Element,
  information: SurveyInformationElement,
};

export default function MobileSurvey() {
  const configObj = useSettingsStore((state) => state.configObj);
  const lang = useSettingsStore((state) => state.langObj);
  const questions = useSettingsStore((state) => state.surveyQuestionObjArray);
  const setCurrentPage = useStore((state) => state.setCurrentPage);
  const setProgressScore = useStore((state) => state.setProgressScore);
  const check = useStore((state) => state.checkRequiredQuestionsComplete);
  const viewSize = useStore((state) => state.mobileSurveyViewSize);
  const setTriggerHelpModal = useStore((state) => state.setTriggerMobileSurveyHelpModal);
  const triggerPreventNavModal = useStore((state) => state.triggerSurveyPreventNavModal);
  const setTriggerPreventNavModal = useStore((state) => state.setTriggerSurveyPreventNavModal);
  const orientation = useScreenOrientation();
  const startTimeRef = useRef(null);

  // Prefer the persisted setting on initial mount, then use live Zustand changes.
  const initialViewSize = useRef(viewSize);
  const persisted = readJSON("m_ViewSizeObject", {}, isRecord).survey;
  const size = Number(viewSize === initialViewSize.current ? (persisted ?? viewSize) : viewSize);
  const safeViewSize = Number.isFinite(size) && size > 0 && size <= 100 ? size : 72;

  useEffect(() => {
    startTimeRef.current = Date.now();
    setCurrentPage("survey");
    setProgressScore(20);
    try {
      localStorage.setItem("currentPage", "survey");
    } catch (error) {
      console.error("Unable to persist survey page", error);
    }
    return () => calculateTimeOnPage(startTimeRef.current, "surveyPage", "surveyPage");
  }, [setCurrentPage, setProgressScore]);

  const landscape =
    orientation === "landscape-primary" || orientation === "landscape-secondary" || orientation === "landscape";
  const visibleQuestions = Array.isArray(questions)
    ? questions.filter((q) => q && Object.prototype.hasOwnProperty.call(QUESTION_COMPONENTS, q.type))
    : [];

  // Hide instead of unmounting the question tree while the device rotates.
  return (
    <>
      {landscape && (
        <OrientationDiv>
          <h1>{renderHTML(lang?.screenOrientationText)}</h1>
        </OrientationDiv>
      )}
      <MainContainer hidden={landscape}>
        <SortTitleBar $background={configObj?.headerBarColor}>
          {renderHTML(lang?.surveyHeader)}
          <HelpButton
            type="button"
            aria-label={plainText(lang?.mobileSurveyHelpButtonLabel) || "Survey help"}
            onClick={() => setTriggerHelpModal(true)}
          >
            <HelpSymbol aria-hidden="true" />
          </HelpButton>
        </SortTitleBar>
        {!landscape && (
          <>
            <MobileModal
              trigger={triggerPreventNavModal}
              setTrigger={setTriggerPreventNavModal}
              head={renderHTML(lang?.surveyPreventNavModalHead)}
              text={renderHTML(lang?.surveyPreventNavModalText)}
              showArrow={false}
              height="150px"
            />
            <MobileSurveyHelpModal />
          </>
        )}
        <Container $viewSize={safeViewSize}>
          {visibleQuestions.length === 0 ? (
            <NoQuestionsDiv>{renderHTML(lang?.mobileSurveyNoQuestions) || "No questions added."}</NoQuestionsDiv>
          ) : (
            visibleQuestions.map((question) => {
              const Component = QUESTION_COMPONENTS[question.type];
              const opts =
                question.type !== "information" &&
                configObj?.requiredAnswersObj?.[questionKey(question)] === "no-*?*-response"
                  ? { ...question, required: true }
                  : question;
              return <Component key={questionKey(question)} check={check} opts={opts} />;
            })
          )}
        </Container>
        <BoxSizeMessage>{renderHTML(lang?.expandViewMessage)}</BoxSizeMessage>
      </MainContainer>
    </>
  );
}

const NoQuestionsDiv = styled.div`
  margin-top: 50px;
  font-size: 24px;
  font-weight: bold;
`;
const SortTitleBar = styled.div`
  box-sizing: border-box;
  display: flex;
  width: 100%;
  padding: 5px 6px 0 10px;
  min-height: 30px;
  background-color: ${({ $background }) => $background};
  justify-content: space-between;
  align-items: center;
  color: white;
  font-weight: bold;
  font-size: 4.5vw;
  user-select: none;
`;
const Container = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  box-sizing: border-box;
  padding-bottom: 20px;
  width: 98%;
  height: ${({ $viewSize }) => $viewSize}vh;
  height: ${({ $viewSize }) => $viewSize}dvh;
  overflow-x: hidden;
  overflow-y: auto;
  border: 1px solid lightgray;
  border-radius: 10px;
  color: ${({ theme }) => theme.mobileText};
  > * {
    flex-shrink: 0;
  }
`;
const HelpButton = styled.button`
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 44px;
  height: 32px;
  border: 0;
  padding: 0;
  background: transparent;
  cursor: pointer;
  svg {
    width: 20px;
    height: 20px;
  }
`;
const OrientationDiv = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  width: 100%;
  height: 100vh;
  color: ${({ theme }) => theme.mobileText};
`;
const BoxSizeMessage = styled.div`
  text-align: center;
  font-size: 1.5vh;
  font-weight: bold;
  margin-top: 10px;
  width: 80vw;
  user-select: none;
`;
const MainContainer = styled.div`
  display: flex;
  flex-direction: column;
  width: 100%;
  align-items: center;
  &[hidden] {
    display: none;
  }
`;
