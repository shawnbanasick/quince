// ** opt. 2024-12-21 **

import styled from "styled-components";
import { withRouter } from "react-router-dom";
import getObjectValues from "lodash/values";

import useSettingsStore from "../../globalState/useSettingsStore";
import useStore from "../../globalState/useStore";

import { checkPostsortNavigation } from "../postsort/mobilePostsortState";

const getConfigObj = (state) => state.configObj;
const getMapObj = (state) => state.mapObj;
const getSetTrigMobilePrePrevNavModal = (state) => state.setTriggerMobilePresortPreventNavModal;
const getCurrentPage = (state) => state.currentPage;
const getSetCheckReqQuesCompl = (state) => state.setCheckRequiredQuestionsComplete;
const getSetTrigSurvPrevNavModal = (state) => state.setTriggerSurveyPreventNavModal;
const getSetShowPostsortCommentHighlighting = (state) => state.setShowPostsortCommentHighlighting;
const getSetTriggerMobilePostsortPreventNavModal = (state) => state.setTriggerMobilePostsortPreventNavModal;
const getSetTriggerMobileThinPreventNavModal = (state) => state.setTriggerMobileThinPreventNavModal;
const getHasScrolledToBottomSort = (state) => state.hasScrolledToBottomSort;
const getSetTriggerMobileSortScrollBottomModal = (state) => state.setTriggerMobileSortScrollBottomModal;
const getPartId = (state) => state.partId;

const MobileNextButton = (props) => {
  // GLOBAL STATE
  const configObj = useSettingsStore(getConfigObj);
  const mapObj = useSettingsStore(getMapObj);
  const setTriggerPresortPreventNavModal = useStore(getSetTrigMobilePrePrevNavModal);
  const currentPage = useStore(getCurrentPage);
  const setCheckRequiredQuestionsComplete = useStore(getSetCheckReqQuesCompl);
  const setTriggerSurveyPreventNavModal = useStore(getSetTrigSurvPrevNavModal);
  const setShowPostsortCommentHighlighting = useStore(getSetShowPostsortCommentHighlighting);
  const setTriggerMobilePostsortPreventNavModal = useStore(getSetTriggerMobilePostsortPreventNavModal);
  const setTriggerMobileThinPreventNavModal = useStore(getSetTriggerMobileThinPreventNavModal);
  const hasScrolledToBottomSort = useStore(getHasScrolledToBottomSort);
  const setTriggerMobileSortScrollBottomModal = useStore(getSetTriggerMobileSortScrollBottomModal);
  const partId = useStore(getPartId);

  // PERSISTENT STATE
  const {
    history,
    location: _location,
    match: _match,
    staticContext: _staticContext,
    to,
    onClick,
    width,
    // ⬆ filtering out props that `button` doesn’t know what to do with.
    ...rest
  } = props;

  const checkForNextPageConditions = () => {
    if (currentPage === "presort") {
      const isPresortFinished = localStorage.getItem("m_PresortFinished");
      if (isPresortFinished === "true" || isPresortFinished === true) {
        setTriggerPresortPreventNavModal(false);
        localStorage.setItem("m_PresortDisplayStatements", JSON.stringify({ display: false }));
        return true;
      } else {
        setTriggerPresortPreventNavModal(true);
        return false;
      }
    }

    if (currentPage === "landing" && configObj.initialScreen === "partId") {
      if (partId === null || partId === undefined || partId === "") {
        return false;
      } else {
        return true;
      }
    }

    if (currentPage === "landing" && configObj.initialScreen === "partId-access") {
      if (partId === null || partId === undefined || partId === "") {
        return false;
      } else {
        return true;
      }
    }

    if (currentPage === "thin") {
      const isThinFinished = localStorage.getItem("m_ThinningFinished");
      if (isThinFinished === "true") {
        return true;
      } else {
        setTriggerMobileThinPreventNavModal(true);
        return false;
      }
    }

    if (currentPage === "sort") {
      if (hasScrolledToBottomSort === false) {
        setTriggerMobileSortScrollBottomModal(true);
        return false;
      } else {
        return true;
      }
    }

    if (currentPage === "postsort") {
      const complete = checkPostsortNavigation(mapObj, configObj);
      if (!complete) {
        setShowPostsortCommentHighlighting(true);
        setTriggerMobilePostsortPreventNavModal(true);
        return false;
      }
      setTriggerMobilePostsortPreventNavModal(false);
      return true;
    }

    if (currentPage === "survey") {
      let resultsSurvey;
      try {
        resultsSurvey = JSON.parse(localStorage.getItem("resultsSurvey"));
      } catch {
        resultsSurvey = null;
      }
      const values = getObjectValues(resultsSurvey);
      const includesNoResponse = resultsSurvey === null || values.includes("no-*?*-response");
      if (includesNoResponse) {
        // to turn on yellow color for unanswered
        setCheckRequiredQuestionsComplete(true);
        setTriggerSurveyPreventNavModal(true);
        return false;
      } else {
        return true;
      }
    }

    // for pages without checks
    return true;
  };

  return (
    <NextButton
      {...rest} // `children` is just another prop!
      $width={width}
      type={rest.type ?? "button"}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        if (checkForNextPageConditions()) {
          history.push(to);
        }
      }}
      tabIndex={rest.tabIndex ?? 0}
    />
  );
};
export default withRouter(MobileNextButton);

const NextButton = styled.button`
  display: flex;
  justify-content: center;
  border-color: #2e6da4;
  color: white;
  font-size: 1.5vh;
  font-weight: bold;
  padding: 0.5em;
  border-radius: 3px;
  text-decoration: none;
  width: ${(props) => `${props.$width ?? 80}px`};
  height: 28px;
  /* margin-right: 2vw; */
  align-items: center;
  user-select: none;

  background-color: ${({ theme, active }) => (active ? theme.secondary : theme.primary)};

  /* &:hover {
    background-color: ${({ theme }) => theme.secondary};
  }

  &:focus {
    background-color: ${({ theme }) => theme.focus};
  } */
`;
