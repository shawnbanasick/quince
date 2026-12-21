// ** opt 2026-12-20 */

import React, { useEffect, useMemo, useRef, useState } from "react";
import styled, { keyframes } from "styled-components";
import ReactHtmlParser from "html-react-parser";
import decodeHTML from "../../utilities/decodeHTML";
import calculateTimeOnPage from "../../utilities/calculateTimeOnPage";
import LandingModal from "../landing/LandingModal";
import LogInScreen from "./LogInScreen";
import { setLoginStatus } from "./useLoginForm";
import MobileLogInScreen from "./MobileLogInScreen";
import MobilePartIdScreen from "./MobilePartIdScreen";
import MobileAccessCodeScreen from "./MobileAccessCodeScreen";
import PartIdScreen from "./PartIdScreen";
import AccessCodeScreen from "./AccessCodeScreen";
import checkForIeBrowser from "./checkForIeBrowser";
import InternetExplorerWarning from "./InternetExplorerWarning";
import parseParams from "./parseParams";
import LocalStart from "./LocalStart";
import useSettingsStore from "../../globalState/useSettingsStore";
import useStore from "../../globalState/useStore";
import setMaxIterations from "../thinning/setMaxIterations";
import createRightLeftArrays from "../thinning/createRightLeftArrays";
import createColumnData from "../thinning/createColumnData";
import detectMobileBrowser from "../../utilities/detectMobileBrowser";
import useScreenOrientation from "../../utilities/useScreenOrientation";
import { resetPostsortComments } from "../../utilities/postsortCommentStorage";
import shuffle from "lodash/shuffle";
import { DRAFT_PREFIX, isRecord, questionKey, resetSurveyPersistenceFailures, unanswered } from "../../utilities/surveyResultUtils";
import { v4 as uuid } from "uuid";

// Participant identifiers intentionally survive a survey-session reset.
const SESSION_STORAGE_KEYS = [
  "columns",
  "sortColumns",
  "columnStatements",
  "presortSortedCards",
  "HC-requiredCommentsObj",
  "LC-requiredCommentsObj",
  "HC2-requiredCommentsObj",
  "LC2-requiredCommentsObj",
  "cumulativelandingPageDuration",
  "cumulativepostsortPageDuration",
  "cumulativepresortPageDuration",
  "cumulativesortPageDuration",
  "cumulativethinningPageDuration",
  "cumulativesurveyPageDuration",
  "cumulativethinPageDuration",
  "cumulativesubmitPageDuration",
  "lastAccesslandingPage",
  "lastAccesspresortPage",
  "lastAccesssortPage",
  "lastAccesspostsortPage",
  "lastAccesssurveyPage",
  "timeOnlandingPage",
  "timeOnpresortPage",
  "timeOnthinningPage",
  "timeOnsortPage",
  "timeOnpostsortPage",
  "timeOnsurveyPage",
  "resultsPresort",
  "resultsSort",
  "resultsPostsort",
  "resultsSurvey",
  "postsortCommentCardCount",
  "allCommentsObj",
  "newCols",
  "posSortedLocal",
  "negSortedLocal",
  "currentLeftIteration",
  "currentRightIteration",
  "isNotReload",
  "posSorted",
  "negSorted",
  "selectedPosItems",
  "selectedNegItems",
  "m_PresortStatementCount",
  "presortArray2",
  "thinDisplayControllerArray",
  "mobilePresortFontSize",
  "m_SortArray1",
  "m_FontSizeObject",
  "m_ViewSizeObject",
  "m_FinalThinCols",
  "m_NegRequiredStatesObj",
  "m_PosRequiredStatesObj",
  "CumulativeTimelandingPage",
  "CumulativeTimepresortPage",
  "CumulativeTimethinningPage",
  "CumulativeTimesortPage",
  "CumulativeTimepostsortPage",
  "CumulativeTimesurveyPage",
  "m_ThinDisplayStatements",
  "m_HasDisplayedFirstThinModal",
  "m_PostSortResultsObj",
  "m_PresortResults",
  "m_SortCharacteristicsArray",
  "m_ThinningFinished",
  "m_PresortFinished",
  "m_MinWordCountPostsortObject",
  "m_UnforcedPattern",
  "m_ThinScrollBottom",
  "m_ViewedBottomSort",
  "m_NeedsToScroll",
  "noResponseCheckArrayHC1",
  "noResponseCheckArrayHC2",
  "noResponseCheckArrayLC1",
  "noResponseCheckArrayLC2",
  "presortArray",
  "baserowSubmissionRecord",
  "sessionId",
  "finalSortColData",
  "sortRightArrays",
  "sortLeftArrays",
  "thinningSide",
  "m_PresortDisplayStatements",
  "lastAccessthinningPage",
  "lastAccessthinPage",
  "lastAccesssubmitPage",
  "timeOnthinPage",
  "timeOnsubmitPage",
];

const PARTICIPANT_KEYS = new Set([
  "urlUsercode",
  "randomId",
  "partId",
  "urlUsercodeSource",
]);
const SESSION_MARKER_KEY = "kadeLandingSession";
const DEFAULT_CARD_HEIGHT = 40;
const isEnabled = (value) => value === true || value === "true";
const isValidCode = (value) =>
  typeof value === "string" &&
  value.trim() !== "" &&
  !["undefined", "null", "not_set"].includes(value.trim());

const writeJSON = (key, value) =>
  localStorage.setItem(key, JSON.stringify(value));

const positiveNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : null;
};

const getLangObj = (state) => state.langObj;
const getConfigObj = (state) => state.configObj;
const getMapObject = (state) => state.mapObj;
const getStatementsObj = (state) => state.statementsObj;
const getDataLoaded = (state) => state.dataLoaded;
const getDisplayLandingContent = (state) => state.displayLandingContent;

// Survey identity: keep the route (including hash-router URLs) and query.
// An explicit navigation from a non-landing page also starts a new session.
function getSurveyLocation() {
  return (
    window.location.pathname + window.location.search + window.location.hash
  );
}

function readSessionMarker() {
  const raw = sessionStorage.getItem(SESSION_MARKER_KEY);
  if (!raw) return null;
  try {
    const marker = JSON.parse(raw);
    return marker && typeof marker === "object" ? marker : null;
  } catch {
    return null;
  }
}

function shouldResumeSession(marker, location, incomingCode) {
  return Boolean(
    marker &&
    marker.location === location &&
    isValidCode(marker.sessionId) &&
    localStorage.getItem("sessionId") === marker.sessionId &&
    localStorage.getItem("currentPage") === "landing" &&
    (!incomingCode || incomingCode === localStorage.getItem("urlUsercode")),
  );
}

function getIncomingParticipantCode() {
  const raw = parseParams(window.location.href);
  if (!isValidCode(raw)) return null;
  // Retain the existing parseParams normalization for backwards compatibility.
  const code = raw.replace(/\/|#/g, "").trim();
  return isValidCode(code) ? code : null;
}

function initializeParticipantIdentity(incomingCode) {
  const storedCode = localStorage.getItem("urlUsercode");
  const code =
    incomingCode || (isValidCode(storedCode) ? storedCode : "not_set");
  const source = incomingCode
    ? "url"
    : isValidCode(storedCode)
      ? "storage"
      : "none";

  localStorage.setItem("urlUsercode", code);
  localStorage.setItem("urlUsercodeSource", source);
  // A random ID belongs to the participant, not to this survey.
  if (!isValidCode(localStorage.getItem("randomId"))) {
    localStorage.setItem("randomId", uuid().substring(0, 12));
  }
  // partId is owned by the login components. Do not overwrite or clear it.
  return code;
}

// Optional integration points for the survey-completion/new-participant flow.
// Call before navigating (and remounting LandingPage), not during rendering.
// Invalidating the marker defers the actual reset until valid study data loads.
export function prepareNextSurveySession() {
  sessionStorage.removeItem(SESSION_MARKER_KEY);
}

// Use only when a different participant is about to begin; never when chaining.
export function prepareNewParticipantSession() {
  prepareNextSurveySession();
  PARTICIPANT_KEYS.forEach((key) => localStorage.removeItem(key));
  // Clear in-memory login identity and drafts as well as persistent identity.
  useStore.getState().setPartId("");
  setLoginStatus(false);
  useStore.setState({
    userInputPartId: "",
    userInputAccessCode: "",
    displayPartIdWarning: false,
    displayAccessCodeWarning: false,
    displayLandingContent: false,
    displayNextButton: false,
  });
}

function getRequiredAnswerKeys(config) {
  const answers = config.requiredAnswersObj;
  return answers && typeof answers === "object" && !Array.isArray(answers)
    ? Object.keys(answers)
    : [];
}

function resetSurveySession(statements, config, previousMarker) {
  const keys = new Set(SESSION_STORAGE_KEYS);
  const questions = useSettingsStore.getState().surveyQuestionObjArray;
  const currentQuestions = Array.isArray(questions) ? questions.filter(Boolean) : [];
  const previousDraftKeys = Array.isArray(previousMarker?.surveyDraftKeys) ? previousMarker.surveyDraftKeys : [];
  previousDraftKeys.forEach((key) => { if (typeof key === "string") keys.add(key); });
  currentQuestions.forEach((opts) => {
    keys.add(questionKey(opts));
    if (typeof opts.id === "string" && opts.id) keys.add(opts.id);
  });
  const previousKeys = Array.isArray(previousMarker?.requiredAnswerKeys)
    ? previousMarker.requiredAnswerKeys
    : [];
  const currentKeys = getRequiredAnswerKeys(config);
  [previousKeys, currentKeys].forEach((answerKeys) => {
    answerKeys.forEach((key, index) => {
      if (typeof key === "string") keys.add(key);
      keys.add(`itemNum${index + 1}`);
    });
  });

  // Remove all numbered mobile comment entries, even if the preceding study
  // had more statements than this one.
  for (let i = 0; i < localStorage.length; i += 1) {
    const key = localStorage.key(i);
    if (key && (/^m_PostsortComment\(s\d+\)$/.test(key) || key.startsWith(DRAFT_PREFIX) || /^itemNum\d+$/.test(key))) keys.add(key);
  }

  keys.forEach((key) => {
    if (!PARTICIPANT_KEYS.has(key) && key !== "currentPage") {
      localStorage.removeItem(key);
    }
  });

  resetPostsortComments();

  const initialResults = isRecord(config.requiredAnswersObj) ? { ...config.requiredAnswersObj } : {};
  currentQuestions.forEach((opts) => {
    const key = questionKey(opts);
    initialResults[key] = opts.type === "information" ? "info. - na"
      : initialResults[key] === "no-*?*-response" ? initialResults[key] : unanswered(opts);
  });
  writeJSON("resultsSurvey", initialResults);
  resetSurveyPersistenceFailures();
  useStore.getState().setCheckRequiredQuestionsComplete(false);
  useStore.getState().setTriggerSurveyPreventNavModal(false);

  writeJSON("m_FontSizeObject", { presort: 2, thin: 2, sort: 2, postsort: 2 });
  writeJSON("m_ViewSizeObject", {
    presort: 42,
    thin: 68,
    sort: 72,
    postsort: 72,
    survey: 72,
  });
  writeJSON("m_ThinDisplayStatements", { display: true });
  writeJSON("m_PresortDisplayStatements", { display: true });
  writeJSON("m_PresortResults", []);
  writeJSON("m_FinalThinCols", []);
  writeJSON("newCols", statements.columnStatements);

  // Preserve the original behavior for studies that enable mobile mode.
  if (config.setupTarget !== "local" && isEnabled(config.useMobileMode)) {
    writeJSON(
      "presortArray",
      shuffle(statements.columnStatements.statementList),
    );
  }
}

function validateStudyData(config, map, statements) {
  if (
    !config ||
    !Array.isArray(map?.qSortHeaders) ||
    !Array.isArray(map?.qSortPattern) ||
    !statements?.columnStatements
  ) {
    throw new Error("Missing study configuration, sort map, or statements.");
  }

  const headers = [...map.qSortHeaders];
  const pattern = map.qSortPattern.map(Number);

  if (
    !headers.length ||
    headers.length !== pattern.length ||
    pattern.some((count) => !Number.isInteger(count) || count < 0) ||
    Math.max(...pattern) <= 0
  ) {
    throw new Error("Invalid Q-sort distribution.");
  }

  if (
    config.setupTarget !== "local" &&
    isEnabled(config.useMobileMode) &&
    !Array.isArray(statements.columnStatements.statementList)
  ) {
    throw new Error("Missing mobile statement list.");
  }

  return { headers, pattern };
}

function initializeSortData(headers, pattern) {
  localStorage.setItem("currentLeftIteration", "0");
  localStorage.setItem("currentRightIteration", "0");
  localStorage.setItem("isNotReload", "true");
  localStorage.setItem("thinningSide", "rightSide");

  const maxIterations = setMaxIterations(pattern);
  const finalSortColData = createColumnData(headers, pattern);
  const rightLeftArrays = createRightLeftArrays(
    [...finalSortColData],
    maxIterations,
  );

  writeJSON("finalSortColData", finalSortColData);
  writeJSON("sortRightArrays", [...rightLeftArrays[1]]);
  writeJSON("sortLeftArrays", [...rightLeftArrays[0]]);
}

function getFontSize(key, configured, resume) {
  const stored = resume ? localStorage.getItem(key) : null;
  const candidate = stored ?? configured;
  if (typeof candidate === "number") return positiveNumber(candidate);
  if (
    typeof candidate === "string" &&
    candidate.trim() &&
    !["undefined", "null", "NaN", "Infinity"].includes(candidate.trim())
  ) {
    const number = positiveNumber(candidate);
    if (number !== null)
      return typeof configured === "number" ? number : candidate;
    // Retain existing CSS-unit configuration values.
    if (/^\d+(?:\.\d+)?(?:px|em|rem|%|vw|vh|pt)$/.test(candidate.trim()))
      return candidate;
  }
  return null;
}

function initializeCardSettings(config, pattern, store, resume) {
  const maximum = Math.max(...pattern);
  const available = window.innerHeight - 150;
  const calculatedHeight =
    available > 0 && maximum > 0
      ? Math.max(1, available / maximum)
      : DEFAULT_CARD_HEIGHT;
  const configuredMinimum = isEnabled(config.setMinCardHeightSort)
    ? positiveNumber(config.minCardHeightSort)
    : null;
  const existingHeight = resume
    ? positiveNumber(localStorage.getItem("cardHeightSort"))
    : null;
  const height = Math.max(
    existingHeight ?? calculatedHeight,
    configuredMinimum ?? 0,
  );

  localStorage.setItem("cardHeightSort", String(height));
  store.setCardHeightSort(height);

  if (configuredMinimum !== null) {
    store.setMinCardHeightSort(configuredMinimum);
  }

  if (isEnabled(config.setDefaultFontSizePresort)) {
    const size = getFontSize(
      "fontSizePresort",
      config.defaultFontSizePresort,
      resume,
    );
    if (size !== null) localStorage.setItem("fontSizePresort", String(size));
  }
  if (isEnabled(config.setDefaultFontSizeSort)) {
    const size = getFontSize(
      "fontSizeSort",
      config.defaultFontSizeSort,
      resume,
    );
    if (size !== null) {
      store.setCardFontSizeSort(size);
      localStorage.setItem("fontSizeSort", String(size));
    }
  }
  if (isEnabled(config.setDefaultFontSizePostsort)) {
    const size = getFontSize(
      "fontSizePostsort",
      config.defaultFontSizePostsort,
      resume,
    );
    if (size !== null) {
      store.setCardFontSizePostsort(size);
      localStorage.setItem("fontSizePostsort", String(size));
    }
  }
  if (isEnabled(config.setMinCardHeightPostsort)) {
    const minimum = positiveNumber(config.minCardHeightPostsort);
    if (minimum !== null) {
      const existing = resume
        ? positiveNumber(localStorage.getItem("cardHeightPostsort"))
        : null;
      store.setMinCardHeightPostsort(minimum);
      localStorage.setItem(
        "cardHeightPostsort",
        String(Math.max(existing ?? minimum, minimum)),
      );
    }
  }
}

function createPostsortCommentCheckObject(pattern, config) {
  const result = {};
  const add = (prefix, count) => {
    for (let i = 0; i < (count ?? 0); i += 1) result[`${prefix}-${i}`] = false;
  };

  add("hc", pattern[pattern.length - 1]);
  add("lc", pattern[0]);
  if (isEnabled(config.showSecondPosColumn) && pattern.length > 1) {
    add("hc2", pattern[pattern.length - 2]);
  }
  if (isEnabled(config.showSecondNegColumn) && pattern.length > 1) {
    add("lc2", pattern[1]);
  }
  return result;
}

function initializeLandingSession(config, map, statements) {
  // Validate before deleting anything.
  const { headers, pattern } = validateStudyData(config, map, statements);
  const location = getSurveyLocation();
  const previousMarker = readSessionMarker();
  const incomingCode = getIncomingParticipantCode();
  const resume = shouldResumeSession(previousMarker, location, incomingCode);
  const store = useStore.getState();

  let sessionId;
  if (resume) {
    sessionId = previousMarker.sessionId;
  } else {
    resetSurveySession(statements, config, previousMarker);
    initializeSortData(headers, pattern);
    sessionId = uuid();
    localStorage.setItem("sessionId", sessionId);
  }

  const participantCode = initializeParticipantIdentity(incomingCode);
  store.setUrlUsercode(participantCode);
  initializeCardSettings(config, pattern, store, resume);
  store.setPostsortCommentCheckObj(
    createPostsortCommentCheckObject(pattern, config),
  );

  // A fresh survey must validate its own access requirements, even when
  // chained to a survey where the participant has already logged in.
  // Restore the participant ID without automatically granting access.
  // LocalStart owns its own navigation behavior for local studies.
  if (config.setupTarget !== "local") {
    const savedPartId = localStorage.getItem("partId");
    if (!resume) {
      store.setPartId(savedPartId ?? "");
      setLoginStatus(false);
      useStore.setState({
        userInputPartId: savedPartId ?? "",
        userInputAccessCode: "",
        displayPartIdWarning: false,
        displayAccessCodeWarning: false,
        displayLandingContent: false,
        displayNextButton: false,
      });
    } else if (!store.displayLandingContent && !store.userInputPartId && savedPartId) {
      // Reload of an existing landing page: show the committed ID, if any.
      // Never restore an access code or silently bypass access validation.
      store.setPartId(savedPartId);
      store.setUserInputPartId(savedPartId);
    }
  }
  if (config.setupTarget !== "local") {
    store.setDisplayNextButton(
      !checkForIeBrowser() &&
        (config.initialScreen === "anonymous" ||
          (["partId-access", "partId", "access"].includes(
            config.initialScreen,
          ) &&
            Boolean(useStore.getState().displayLandingContent))),
    );
  } else if (config.initialScreen === "anonymous") {
    store.setDisplayNextButton(true);
  }

  store.setProgressScore(10);
  store.setCurrentPage("landing");
  localStorage.setItem("currentPage", "landing");

  // Commit the marker last: failed initialization is not a resumable session.
  sessionStorage.setItem(
    SESSION_MARKER_KEY,
    JSON.stringify({
      sessionId,
      location,
      requiredAnswerKeys: getRequiredAnswerKeys(config),
      surveyDraftKeys: (Array.isArray(useSettingsStore.getState().surveyQuestionObjArray)
        ? useSettingsStore.getState().surveyQuestionObjArray : [])
        .filter(Boolean).flatMap((opts) => [questionKey(opts), opts.id]).filter((key) => typeof key === "string"),
    }),
  );

  return sessionId;
}

function useLandingTiming(active) {
  useEffect(() => {
    if (!active) return undefined;
    let start = Date.now();
    const sessionId = localStorage.getItem("sessionId");
    const flush = () => {
      if (start === null) return;
      const startedAt = start;
      start = null;
      try {
        if (localStorage.getItem("sessionId") === sessionId) {
          calculateTimeOnPage(startedAt, "landingPage", "landingPage");
        }
      } catch (error) {
        console.error("Unable to persist landing page duration.", error);
      }
    };
    const resume = () => {
      if (start === null) start = Date.now();
    };

    window.addEventListener("pagehide", flush);
    window.addEventListener("pageshow", resume);
    return () => {
      window.removeEventListener("pagehide", flush);
      window.removeEventListener("pageshow", resume);
      flush();
    };
  }, [active]);
}

function useLocalizedHtml(value) {
  // Configuration HTML is expected to be trusted, as in the original app.
  return useMemo(() => {
    if (typeof value !== "string" || value === "") return "";
    return ReactHtmlParser(decodeHTML(value)) || "";
  }, [value]);
}

// Render the child screens only after initialization has completed. Their
// effects must never race with removal of the previous session's data.
const LandingPage = () => {
  const loaded = useStore(getDataLoaded);
  const config = useSettingsStore(getConfigObj);
  const map = useSettingsStore(getMapObject);
  const statements = useSettingsStore(getStatementsObj);
  const initializedRef = useRef(false);
  const [status, setStatus] = useState("waiting");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!loaded || initializedRef.current) return;
    try {
      initializeLandingSession(config, map, statements);
      initializedRef.current = true;
      setStatus("ready");
    } catch (error) {
      console.error("Unable to initialize landing session.", error);
      setStatus("error");
    }
  }, [loaded, config, map, statements, retry]);

  useLandingTiming(status === "ready");

  if (!loaded) return null;
  if (status === "error") {
    return (
      <ContainerDiv role="alert">
        <p>
          Unable to start the survey. Please check the study configuration and
          browser storage.
        </p>
        <button
          type="button"
          onClick={() => {
            setStatus("waiting");
            setRetry((n) => n + 1);
          }}
        >
          Try again
        </button>
      </ContainerDiv>
    );
  }
  if (status !== "ready") return null;
  return <LandingContent />;
};

const LandingContent = () => {
  const lang = useSettingsStore(getLangObj);
  const config = useSettingsStore(getConfigObj);
  const displayLandingContent = useStore(getDisplayLandingContent);
  const screenOrientation = useScreenOrientation();
  const isMobile = detectMobileBrowser();
  const useMobileLayout =
    config.setupTarget !== "local" &&
    isEnabled(config.useMobileMode) &&
    isMobile;
  const isLandscape =
    typeof screenOrientation === "string" &&
    screenOrientation.startsWith("landscape");

  const landingHead = useLocalizedHtml(lang?.landingHead);
  const welcomeText = useLocalizedHtml(lang?.welcomeText);
  const mobileWelcomeText = useLocalizedHtml(lang?.mobileWelcomeText);
  const orientationText = useLocalizedHtml(lang?.screenOrientationText);

  if (useMobileLayout && isLandscape) {
    return (
      <OrientationDiv>
        <div>
          {orientationText ||
            "Please rotate your device to portrait orientation."}
        </div>
      </OrientationDiv>
    );
  }

  if (config.setupTarget === "local") {
    return (
      <ContainerDiv>
        <LocalStart />
      </ContainerDiv>
    );
  }

  const initialScreen = config.initialScreen;
  const isIe = checkForIeBrowser();
  const knownAccessMode = [
    "anonymous",
    "partId-access",
    "partId",
    "access",
  ].includes(initialScreen);
  const showWelcome =
    !isIe &&
    knownAccessMode &&
    (initialScreen === "anonymous" || Boolean(displayLandingContent));
  const showLogin = !isIe && !showWelcome && initialScreen === "partId-access";
  const showPartId = !isIe && !showWelcome && initialScreen === "partId";
  const showAccess = !isIe && !showWelcome && initialScreen === "access";

  const TitleBar = useMobileLayout ? MobileSortTitleBar : SortTitleBar;
  const Container = useMobileLayout ? MobileContainerDiv : ContainerDiv;
  const Content = useMobileLayout ? MobileContentDiv : ContentDiv;
  const Login = useMobileLayout ? MobileLogInScreen : LogInScreen;
  const Participant = useMobileLayout ? MobilePartIdScreen : PartIdScreen;
  const Access = useMobileLayout ? MobileAccessCodeScreen : AccessCodeScreen;

  return (
    <>
      <TitleBar $background={config.headerBarColor}>{landingHead}</TitleBar>
      {!useMobileLayout && !isIe && <LandingModal />}
      <Container>
        {isIe && <InternetExplorerWarning />}
        {!isIe && !knownAccessMode && (
          <p role="alert">
            The survey access mode is not configured correctly.
          </p>
        )}
        {showLogin && <Login />}
        {showPartId && <Participant />}
        {showAccess && <Access />}
        {showWelcome && (
          <Content>
            <div>{useMobileLayout ? mobileWelcomeText : welcomeText}</div>
          </Content>
        )}
      </Container>
    </>
  );
};

export default LandingPage;

const fadeIn = keyframes`
  from {
    opacity: 0;
  }

  to {
    opacity: 1;
  }
`;

const ContainerDiv = styled.div`
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  margin-bottom: 70px;
  padding-top: 50px;
  transition: 0.3s ease all;
  margin-top: 50px;

  img {
    max-width: 100%;
    height: auto;
    margin-top: 20px;
    margin-bottom: 20px;
  }
  iframe {
    max-width: 100%;
    margin-top: 20px;
    margin-bottom: 20px;
  }
`;

const MobileContainerDiv = styled(ContainerDiv)`
  margin-top: 20px;
  color: ${(props) => {
    return props.theme.mobileText;
  }};
`;

const ContentDiv = styled.div`
  display: flex;
  width: 75vw;
  font-size: 1.25em;
  animation: ${fadeIn} 0.5s linear;
  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
  justify-content: center;
  align-items: center;
`;

const MobileContentDiv = styled(ContentDiv)`
  flex-wrap: wrap;
  width: 90vw;
  height: 100%;
  font-size: max(1rem, 4.1vw);
  color: ${(props) => {
    return props.theme.mobileText;
  }};

  iframe {
    width: 84vw;
    height: 47.2vw;
  }
`;

const SortTitleBar = styled.div`
  width: 100%;
  box-sizing: border-box;
  left: 0;
  padding-left: 1.5vw;
  padding-right: 1.5vw;
  padding-top: 8px;
  min-height: 50px;
  background-color: ${(props) => props.$background};
  display: flex;
  justify-content: center;
  align-items: center;
  color: white;
  font-weight: bold;
  font-size: 28px;
  position: fixed;
  top: 0;
`;

const MobileSortTitleBar = styled(SortTitleBar)`
  font-size: 18px;
`;

const OrientationDiv = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  color: ${(props) => {
    return props.theme.mobileText;
  }};
  width: 100%;
  min-height: 100vh;
  text-align: center;
`;
