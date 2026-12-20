// ** opt 2026-12-20 */

import { useEffect, useState } from "react";
import styled from "styled-components";
import ReactHtmlParser from "html-react-parser";
import { v4 as uuid } from "uuid";

import useSettingsStore from "../../globalState/useSettingsStore";
import useStore from "../../globalState/useStore";

import decodeHTML from "../../utilities/decodeHTML";
import getCurrentDateTime from "../../utilities/getCurrentDateTime";
import getPostsortRequiredColumns from "../../utilities/getPostsortRequiredColumns";
import { getInvalidPostsortKeys } from "../../utilities/getInvalidPostsortKeys";
import SaveLocalDataToLocalStorageButton from "./SaveLocalDataToLocalStorageButton";
import LocalSubmitSuccessModal from "./LocalSubmitSuccessModal";
import convertObjectToResults from "../sort/convertObjectToResults";
import convertObjectToBaserowResults from "../sort/convertObjectToBaserowResults";
import createPresortObject from "./createPresortObject";
import SubmitButtonBaserow from "./SubmitButtonBaserow";
import createBaserowObject from "./createBaserowObject";
import { encodeBaserowText } from "./encodeBaserowText";

const getLangObj = (state) => state.langObj;
const getConfigObj = (state) => state.configObj;
const getMapObj = (state) => state.mapObj;
const getStatementsObj = (state) => state.statementsObj;
const getSetCurrentPage = (state) => state.setCurrentPage;
const getDisplayGoodbyeMessage = (state) => state.displayGoodbyeMessage;
const getSetDisplayGoodbyeMessage = (state) => state.setDisplayGoodbyeMessage;
const getDisplayBelowButtonText = (state) => state.displayBelowButtonText;

const isEnabled = (value) => value === true || value === "true";
const isDisabled = (value) => value === false || value === "false";
const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
const isObject = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

class SubmissionValidationError extends Error {}

// A missing optional object and a corrupt object are different conditions.
const getStoredObject = (key, required = false) => {
  const raw = localStorage.getItem(key);
  if (raw === null) {
    if (!required) return {};
    throw new SubmissionValidationError(
      `Required results are missing: ${key}.`,
    );
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new SubmissionValidationError(
      `Stored results could not be read: ${key}.`,
    );
  }
  if (!isObject(parsed)) {
    throw new SubmissionValidationError(
      `Stored results have an invalid format: ${key}.`,
    );
  }
  if (required && Object.keys(parsed).length === 0) {
    throw new SubmissionValidationError(`Required results are empty: ${key}.`);
  }
  return parsed;
};

const encodePostsortResult = (value) => {
  const text = String(value ?? "");
  const match = text.match(/^(\([^)]+\): )([\s\S]*)$/);

  return match
    ? match[1] + encodeBaserowText(match[2])
    : encodeBaserowText(text);
};

const parseColumnKey = (key) => {
  const match = key.match(/^column(N)?(\d+)_(\d+)$/);
  if (!match)
    throw new SubmissionValidationError(
      "A post-sort result has an invalid column key.",
    );
  return {
    colNum: match[1] ? -Number(match[2]) : Number(match[2]),
    idx: Number(match[3]),
  };
};

// Retain the current r1...rN schema; never silently overwrite a field
// already populated by one of the result-conversion utilities.
const mergeBaserowFields = (target, source) => {
  if (!isObject(source)) {
    throw new SubmissionValidationError(
      "A results converter returned an invalid Baserow object.",
    );
  }
  for (const [key, value] of Object.entries(source)) {
    if (own(target, key) && target[key] !== value) {
      throw new SubmissionValidationError(
        `Conflicting Baserow result field: ${key}.`,
      );
    }
    target[key] = value;
  }
  return target;
};

const validateSort = (sort, mapObj, statementsObj) => {
  if (!isObject(sort.vCols)) {
    throw new SubmissionValidationError("The Q-sort columns are missing.");
  }

  const columns = Object.entries(sort.vCols);
  if (columns.length === 0) {
    throw new SubmissionValidationError("The Q sort is empty.");
  }

  const ids = new Set();
  for (const [, cards] of columns) {
    if (!Array.isArray(cards)) {
      throw new SubmissionValidationError(
        "A Q-sort column has an invalid format.",
      );
    }
    for (const card of cards) {
      if (card?.id == null || String(card.id).trim() === "") {
        throw new SubmissionValidationError(
          "A Q-sort card is missing its statement ID.",
        );
      }
      const id = String(card.id);
      if (ids.has(id)) {
        throw new SubmissionValidationError(
          "The Q sort contains a duplicate statement.",
        );
      }
      ids.add(id);
    }
  }

  if (ids.size === 0) {
    throw new SubmissionValidationError("No statements have been sorted.");
  }

  // The total statement count is independent of how an unforced sort is
  // distributed across columns. Do not impose forced column capacities.
  const totalStatements = Number(statementsObj?.totalStatements);
  const pattern = Object.values(mapObj?.qSortPattern ?? {}).map(Number);
  const patternTotal =
    pattern.length && pattern.every((n) => Number.isInteger(n) && n >= 0)
      ? pattern.reduce((sum, n) => sum + n, 0)
      : 0;
  const expectedCount =
    Number.isSafeInteger(totalStatements) && totalStatements > 0
      ? totalStatements
      : patternTotal;

  if (expectedCount > 0 && ids.size !== expectedCount) {
    throw new SubmissionValidationError(
      `Incomplete Q sort: ${ids.size} of ${expectedCount} statements are present.`,
    );
  }
};

const getActivePostsortSlots = (sort, mapObj, configObj) => {
  const { agreeColDisp1, agreeColDisp2, disagreeColDisp1, disagreeColDisp2 } =
    getPostsortRequiredColumns(mapObj, configObj);
  const columns = [
    agreeColDisp1,
    ...(isEnabled(configObj.showSecondPosColumn) ? [agreeColDisp2] : []),
    ...(isEnabled(configObj.showSecondNegColumn) ? [disagreeColDisp2] : []),
    disagreeColDisp1,
  ].map(String);

  const slots = new Map();
  for (const column of new Set(columns)) {
    const cards = sort.vCols[column];
    if (!Array.isArray(cards)) {
      throw new SubmissionValidationError(
        "A required post-sort column is missing.",
      );
    }
    cards.forEach((card, index) => {
      slots.set(`${column}_${index}`, {
        id: String(card.id),
        commentKey: `textArea-${column}_${index + 1}`,
      });
    });
  }
  return slots;
};

const readPostsortResults = (sort, mapObj, configObj) => {
  const slots = getActivePostsortSlots(sort, mapObj, configObj);
  const results = getStoredObject("resultsPostsort");

  // Reject stale positional comments rather than sending them with the wrong
  // statement. The new post-sort parent rebuilds these mirrors by card ID.
  for (const [key, value] of Object.entries(results)) {
    const slot = slots.get(key);
    if (
      !slot ||
      typeof value !== "string" ||
      !value.startsWith(`(${slot.id}): `)
    ) {
      throw new SubmissionValidationError(
        "Post-sort results do not match the current cards. Please return to the post-sort screen.",
      );
    }
  }

  if (isEnabled(configObj.postsortCommentsRequired)) {
    const allComments = getStoredObject("allCommentsObj");
    const minWordCount = Number(configObj.minWordCountValuePostsort);
    const invalid = getInvalidPostsortKeys(
      [...slots.values()].map(({ commentKey }) => commentKey),
      allComments,
      {
        minWordCountRequired: isEnabled(configObj.requireMinCommentLength),
        minWordCountValue: Number.isFinite(minWordCount)
          ? Math.max(0, minWordCount)
          : 0,
      },
    );
    if (
      [...invalid].length > 0 ||
      [...slots.keys()].some((key) => !own(results, key))
    ) {
      throw new SubmissionValidationError(
        "Required post-sort comments are incomplete.",
      );
    }
  }

  // Build the full active result set from current cards. In particular, do
  // not use stale response-check arrays to synthesize missing comments.
  const completed = {};
  for (const [key, { id }] of slots) {
    completed[key] = own(results, key) ? results[key] : `(${id}): no response`;
  }

  return Object.entries(completed).sort(([keyA], [keyB]) => {
    const a = parseColumnKey(keyA);
    const b = parseColumnKey(keyB);
    return b.colNum - a.colNum || a.idx - b.idx;
  });
};

const getUrlUsercode = () => {
  const urlCode = localStorage.getItem("urlUsercode");
  const legacyCode = localStorage.getItem("usercode");
  return (
    (urlCode && urlCode !== "not_set" ? urlCode : legacyCode) ||
    "no usercode set"
  );
};

const getTimeData = (configObj) => {
  const getTime = (page) =>
    localStorage.getItem(`timeOn${page}Page`) ?? "00:00:00";
  return {
    consent: isDisabled(configObj.showConsentPage) ? "n/a" : getTime("consent"),
    landing: getTime("landing"),
    presort: getTime("presort"),
    thinning: getTime("thinning"),
    sort: getTime("sort"),
    postsort: isEnabled(configObj.showPostsort) ? getTime("postsort") : "n/a",
    survey: isEnabled(configObj.showSurvey) ? getTime("survey") : "n/a",
  };
};

// Build one complete snapshot on entering Submit, not on every render.
const buildSubmissionResults = (configObj, mapObj, statementsObj, randomId) => {
  const sort = getStoredObject("sortColumns", true);
  validateSort(sort, mapObj, statementsObj);

  // Both existing sort converters require presort data. Until those
  // utilities are updated for presort-free studies, do not silently omit
  // the Q sort when the presort object is missing.
  const presort = getStoredObject("resultsPresort", true);
  const isLocal = configObj.setupTarget === "local";
  const timeData = getTimeData(configObj);
  const dateString = getCurrentDateTime();
  const partId = localStorage.getItem("partId") || "no part ID";
  const usercode = getUrlUsercode();
  const creationDate = configObj.creationDate || "unknown date";

  const transmissionResults = {
    projectName: configObj.studyTitle,
    partId,
    randomId,
    urlUsercode: usercode,
    ...createPresortObject(),
  };

  const baserowResults = {
    r1: configObj.studyTitle
      ? `(projectName): ${configObj.studyTitle} - ${creationDate}`
      : `(projectName): my Q study - ${creationDate}`,
    r2: `(randomId): ${randomId}`,
    r3: `(partId): ${partId}`,
    r4: `(urlUsercode): ${usercode}`,
    r5: `(dateTime): ${dateString}`,
    r6: "(desktop/mobile): desktop",
    r7: `(timeOnConsentPage): ${timeData.consent}`,
    r8: `(timeOnWelcomePage): ${timeData.landing}`,
    r9: `(timeOnPresortPage): ${timeData.presort}`,
    r10: `(timeOnRefinePage): ${timeData.thinning}`,
    r11: `(timeOnSortPage): ${timeData.sort}`,
    r12: `(timeOnPostsortPage): ${timeData.postsort}`,
    r13: `(timeOnSurveyPage): ${timeData.survey}`,
  };

  if (!isLocal) mergeBaserowFields(baserowResults, createBaserowObject());

  let baserowCounter = 22;
  if (isEnabled(configObj.showPostsort)) {
    for (const [key, result] of readPostsortResults(sort, mapObj, configObj)) {
      const column = key.split("_")[0];

      // Preserve the complete positional key for local results. Baserow's
      // sequential field names and column/ID prefixes stay unchanged.
      transmissionResults[key] = result;
      if (!isLocal) {
        mergeBaserowFields(baserowResults, {
          [`r${baserowCounter}`]: `${column}: ${encodePostsortResult(result)}`,
        });
      }
      baserowCounter += 1;
    }
  }

  if (isEnabled(configObj.showSurvey)) {
    const survey = getStoredObject("resultsSurvey");
    Object.assign(transmissionResults, survey);
    for (const [key, value] of Object.entries(survey)) {
      // Keep survey field ordering and existing serialization. Encode
      // free-text survey answers separately if your survey schema allows it.
      if (!isLocal) {
        mergeBaserowFields(baserowResults, {
          [`r${baserowCounter}`]: `${key}: ${value ?? "no data"}`,
        });
      }
      baserowCounter += 1;
    }
  }

  // The converters may have their own internal transformations. Supply
  // separate copies so one cannot accidentally mutate the other's input.
  const clone = (value) => JSON.parse(JSON.stringify(value));
  if (isLocal) {
    const resultsSort = convertObjectToResults(
      clone(sort),
      clone(presort),
      configObj.traceSorts,
    );
    if (!isObject(resultsSort) || Object.keys(resultsSort).length === 0) {
      throw new SubmissionValidationError(
        "The Q sort could not be converted to local results.",
      );
    }
    Object.assign(transmissionResults, resultsSort);
  } else {
    const baserowSortResults = convertObjectToBaserowResults(
      clone(sort),
      clone(presort),
    );
    if (
      !isObject(baserowSortResults) ||
      Object.keys(baserowSortResults).length === 0
    ) {
      throw new SubmissionValidationError(
        "The Q sort could not be converted to Baserow results.",
      );
    }
    mergeBaserowFields(baserowResults, baserowSortResults);
  }

  for (const key of Object.keys(transmissionResults)) {
    if (transmissionResults[key] == null) transmissionResults[key] = "no data";
  }
  for (const key of Object.keys(baserowResults)) {
    if (baserowResults[key] == null) baserowResults[key] = "no data";
  }

  return { transmissionResults, baserowResults, randomId, usercode };
};

const getLinkedProjectHref = (url, usercode) => {
  try {
    if (typeof url !== "string" || !url.trim()) return null;
    const target = new URL(url, window.location.href);
    if (!["http:", "https:"].includes(target.protocol)) return null;
    target.hash = `/?usercode=${encodeURIComponent(usercode)}`;
    // Preserve the existing linked-project hash routing convention.
    if (!target.pathname.endsWith("/")) target.pathname += "/";
    return target.href;
  } catch {
    return null;
  }
};

const SubmitPage = () => {
  const langObj = useSettingsStore(getLangObj);
  const configObj = useSettingsStore(getConfigObj);
  const mapObj = useSettingsStore(getMapObj);
  const statementsObj = useSettingsStore(getStatementsObj);
  const setCurrentPage = useStore(getSetCurrentPage);
  const displayGoodbyeMessage = useStore(getDisplayGoodbyeMessage);
  const setDisplayGoodbyeMessage = useStore(getSetDisplayGoodbyeMessage);
  const displayBelowButtonText = useStore(getDisplayBelowButtonText);
  const [showTextAbove, setShowTextAbove] = useState(true);
  const [submissionData, setSubmissionData] = useState(null);
  const [validationError, setValidationError] = useState("");
  const [retryPreparation, setRetryPreparation] = useState(0);

  useEffect(() => {
    setCurrentPage("submit");
    // For online submissions, restore success only from the matching
    // participant/table record in SubmitButtonBaserow. Do not inherit a
    // global success flag from a previous participant.
    if (configObj.setupTarget !== "local") setDisplayGoodbyeMessage(false);
    try {
      localStorage.setItem("currentPage", "submit");
    } catch {
      // The preparation effect reports inaccessible storage separately.
    }
  }, [setCurrentPage, setDisplayGoodbyeMessage, configObj.setupTarget]);

  useEffect(() => {
    if (!configObj || !mapObj) return;

    setSubmissionData(null);
    setValidationError("");
    try {
      let randomId = localStorage.getItem("randomId");
      if (!randomId) {
        randomId = uuid();
        localStorage.setItem("randomId", randomId);
      }
      setSubmissionData(
        buildSubmissionResults(configObj, mapObj, statementsObj, randomId),
      );
    } catch (error) {
      // Do not expose participant data or arbitrary exceptions in logs/UI.
      setValidationError(
        error instanceof SubmissionValidationError
          ? error.message
          : "The submission results could not be prepared. Please return to the previous screen or contact the researcher.",
      );
    }
  }, [configObj, mapObj, statementsObj, retryPreparation]);

  const renderText = (value) => ReactHtmlParser(decodeHTML(value ?? "")) || "";
  const pageHeader = renderText(langObj?.transferHead);
  const headerBarColor = configObj?.headerBarColor;

  if (displayGoodbyeMessage === true) {
    if (isEnabled(configObj.linkToSecondProject)) {
      const url = getLinkedProjectHref(
        configObj.secondProjectUrl,
        submissionData?.usercode ?? getUrlUsercode(),
      );
      return (
        <GoodbyeDiv>
          {renderText(langObj.linkedProjectMessage)}
          {url ? (
            <StyledButton
              id="secondProjectLink"
              href={url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {decodeHTML(langObj.linkedProjectBtnMessage ?? "")}
            </StyledButton>
          ) : (
            <SubmissionWarning role="alert">
              The linked project URL is invalid. Please contact the researcher.
            </SubmissionWarning>
          )}
        </GoodbyeDiv>
      );
    }
    return <GoodbyeDiv>{renderText(langObj.goodbyeMessage)}</GoodbyeDiv>;
  }

  return (
    <>
      <SortTitleBar background={headerBarColor}>{pageHeader}</SortTitleBar>
      <ContainerDiv>
        {validationError ? (
          <SubmissionWarning role="alert">
            {validationError}
            <p>The current results have not been sent.</p>
            <button
              type="button"
              onClick={() => setRetryPreparation((n) => n + 1)}
            >
              Check results again
            </button>
          </SubmissionWarning>
        ) : !submissionData ? (
          <ContentDiv role="status">Preparing results…</ContentDiv>
        ) : configObj.setupTarget === "local" ? (
          <>
            <LocalSubmitSuccessModal />
            <SaveLocalDataToLocalStorageButton
              results={submissionData.transmissionResults}
            />
          </>
        ) : (
          <>
            {showTextAbove && (
              <ContentDiv>{renderText(langObj.transferTextAbove)}</ContentDiv>
            )}
            <SubmitButtonBaserow
              key={`${submissionData.randomId}:${configObj.baserowDatabaseIdNumber}`}
              results={submissionData.baserowResults}
              participantRandomId={submissionData.randomId}
              setShowText={setShowTextAbove}
            />
            {displayBelowButtonText && (
              <ContentDiv>{renderText(langObj.transferTextBelow)}</ContentDiv>
            )}
          </>
        )}
      </ContainerDiv>
    </>
  );
};

export default SubmitPage;

const SortTitleBar = styled.div`
  width: calc(100vw - 4px);
  padding-left: 1.5vw;
  padding-right: 1.5vw;
  padding-top: 5px;
  min-height: 50px;
  background-color: ${(props) => props.background};
  display: flex;
  justify-content: center;
  align-items: center;
  color: white;
  font-weight: bold;
  font-size: 28px;
`;

const ContainerDiv = styled.div`
  display: flex;
  min-height: 600px;
  width: calc(100vw - 4px);
  flex-direction: column;
  justify-content: center;
  align-items: center;
`;

const ContentDiv = styled.div`
  display: flex;
  flex-direction: column;
  justify-content: center;
  text-align: center;
  align-items: center;
  line-height: 1.2em;
  width: 75vw;
  font-size: 1.35em;
  padding: 25px;
  align-self: center;
`;

const GoodbyeDiv = styled.div`
  display: flex;
  width: calc(100vw - 20px);
  height: calc(100vh - 50px);
  font-size: 22px;
  align-items: center;
  justify-content: center;
  flex-direction: column;
`;

const StyledButton = styled.a`
  border-color: #2e6da4;
  color: white;
  font-size: 1.5em;
  font-weight: bold;
  padding: 0.25em 1em;
  border-radius: 3px;
  text-decoration: none;
  width: auto;
  height: 75px;
  justify-self: right;
  margin-right: 35px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 30px;
  margin-bottom: 20px;
  background-color: ${({ theme, active }) =>
    active ? theme.secondary : theme.primary};

  &:hover {
    background-color: ${({ theme }) => theme.secondary};
  }

  &:focus {
    background-color: ${({ theme }) => theme.focus};
  }
`;

const SubmissionWarning = styled.div`
  max-width: 760px;
  width: 75vw;
  padding: 16px;
  border: 1px solid #9c6511;
  border-radius: 4px;
  background: #fff3dc;
  color: #32240e;
  white-space: pre-wrap;
`;
