import styled from "styled-components";
import { withRouter } from "react-router-dom";
import useSettingsStore from "../../globalState/useSettingsStore";
import useStore from "../../globalState/useStore";
import convertObjectToResults from "../sort/convertObjectToResults";
import { checkSurveyNavigation, isTrue, readJSON, isRecord } from "../../utilities/surveyResultUtils";
import PropTypes from "prop-types";
import { getInvalidPostsortKeys } from "../../utilities/getInvalidPostsortKeys";
import getPostsortRequiredColumns from "../../utilities/getPostsortRequiredColumns";

const getConfigObj = (state) => state.configObj;
const getMapObj = (state) => state.mapObj;
const getPresortFinished = (state) => state.presortFinished;
const getSetTrigPrePrevNavModal = (state) =>
  state.setTriggerPresortPreventNavModal;
const getCurrentPage = (state) => state.currentPage;
const getSetCheckReqQuesCompl = (state) =>
  state.setCheckRequiredQuestionsComplete;
const getSetTrigSurvPrevNavModal = (state) =>
  state.setTriggerSurveyPreventNavModal;
const getIsSortingFinished = (state) => state.isSortingFinished;
const getHasOverloadedColumn = (state) => state.hasOverloadedColumn;
const getSetTrigSortPrevNavModal = (state) =>
  state.setTriggerSortPreventNavModal;
const getSetTrigSortOverColMod = (state) =>
  state.setTriggerSortOverloadedColumnModal;
const getColumnStatements = (state) => state.columnStatements;
const getSetResults = (state) => state.setResults;
const getSetShowPostsortCommentHighlighting = (state) =>
  state.setShowPostsortCommentHighlighting;
const getSetTriggerPostsortPreventNavModal = (state) =>
  state.setTriggerPostsortPreventNavModal;
const getIsThinningFinished = (state) => state.isThinningFinished;
const getSetTriggerThinningPreventNavModal = (state) =>
  state.setTriggerThinningPreventNavModal;
const getPartId = (state) => state.partId;

const NextButton = (props) => {

  // GLOBAL STATE
  const configObj = useSettingsStore(getConfigObj);
  const mapObj = useSettingsStore(getMapObj);
  const presortFinished = useStore(getPresortFinished);
  const setTriggerPresortPreventNavModal = useStore(getSetTrigPrePrevNavModal);
  const currentPage = useStore(getCurrentPage);
  const setCheckRequiredQuestionsComplete = useStore(getSetCheckReqQuesCompl);
  const setTriggerSurveyPreventNavModal = useStore(getSetTrigSurvPrevNavModal);
  const isSortingFinished = useStore(getIsSortingFinished);
  const hasOverloadedColumn = useStore(getHasOverloadedColumn);
  const setTriggerSortPreventNavModal = useStore(getSetTrigSortPrevNavModal);
  const setTriggerSortOverloadedColModal = useStore(getSetTrigSortOverColMod);
  const columnStatements = useSettingsStore(getColumnStatements);
  const setResults = useStore(getSetResults);
  const setShowPostsortCommentHighlighting = useStore(
    getSetShowPostsortCommentHighlighting,
  );
  const setTriggerPostsortPreventNavModal = useStore(
    getSetTriggerPostsortPreventNavModal,
  );
  const isThinningFinished = useStore(getIsThinningFinished);
  const setTriggerThinningPreventNavModal = useStore(
    getSetTriggerThinningPreventNavModal,
  );

  const allowUnforcedSorts = configObj?.allowUnforcedSorts;
  const postsortCommentsRequired = configObj?.postsortCommentsRequired;
  const partId = useStore(getPartId);

  const {
    history,
    location: _location,
    match: _match,
    staticContext: _staticContext,
    to = "/",
    onClick = () => {},
    // ⬆ filtering out props that `button` doesn’t know what to do with.
    ...rest
  } = props;

  const checkForNextPageConditions = (
    allowUnforcedSorts,
    isPresortFinished,
  ) => {
    if (currentPage === "presort") {
      if (isPresortFinished === false) {
        setTriggerPresortPreventNavModal(true);
        return false;
      } else {
        return true;
      }
    }

    if (currentPage === "landing" && ["partId", "partId-access"].includes(configObj?.initialScreen)) {
      if (partId === null || partId === undefined || partId === "") {
        return false;
      } else {
        return true;
      }
    }

    if (currentPage === "thin") {
      if (isThinningFinished === false) {
        setTriggerThinningPreventNavModal(true);
        return false;
      } else {
        return true;
      }
    }

    if (currentPage === "sort") {
      if (isSortingFinished === false) {
        // Read sort state only for the sort page; survey navigation does not depend on it.
        const sortColumns = readJSON("sortColumns", null, isRecord);
        // check to see if finished, but had sorting registration error
        if (sortColumns?.imagesList?.length === 0) {
          if (isTrue(allowUnforcedSorts)) {
            // persist results to localStorage
            setResults(convertObjectToResults(columnStatements));
            setTriggerSortPreventNavModal(false);
            return true;
          } else {
            // if forced sort -> allow nav only if no overloaded columns
            if (hasOverloadedColumn === true) {
              setTriggerSortPreventNavModal(false);
              setTriggerSortOverloadedColModal(true);
              return false;
            } else {
              setResults(convertObjectToResults(columnStatements));
              // persist results to localStorage
                setTriggerSortPreventNavModal(false);
              return true;
            }
          }
        } else {
          // not finished sorting
          setTriggerSortPreventNavModal(true);
          return false;
        }
      } else {
        // has finished sorting
        if (isTrue(allowUnforcedSorts)) {
          // unforced ok -> allow nav
          setTriggerSortPreventNavModal(false);
          return true;
        } else {
          // unforced not ok -> allow nav if no overloaded columns
          if (hasOverloadedColumn === true) {
            setTriggerSortPreventNavModal(false);
            setTriggerSortOverloadedColModal(true);
            return false;
          } else {
            setTriggerSortPreventNavModal(false);
            return true;
          }
        }
      }
    }

    if (currentPage === "postsort") {
      const commentsRequired =
        postsortCommentsRequired === true ||
        postsortCommentsRequired === "true";

      if (commentsRequired) {
        const allCommentsObj = readJSON("allCommentsObj", {}, isRecord);
        const vCols = readJSON("columnStatements", null, isRecord)?.vCols;
        // Do not treat unavailable column data as zero required comments.
        if (!isRecord(vCols)) {
          setShowPostsortCommentHighlighting(true);
          setTriggerPostsortPreventNavModal(true);
          return false;
        }

        const minWordCountRequired =
          configObj.requireMinCommentLength === true ||
          configObj.requireMinCommentLength === "true";
        const minWordCountValue = configObj.minWordCountValuePostsort || 0;

        const { requiredColumns } = getPostsortRequiredColumns(
          mapObj,
          configObj,
        );
        const requiredColumnsSet = new Set(requiredColumns);
        if (Object.entries(vCols).some(([columnDisplay, cards]) =>
          requiredColumnsSet.has(columnDisplay) && !Array.isArray(cards))) {
          setShowPostsortCommentHighlighting(true);
          setTriggerPostsortPreventNavModal(true);
          return false;
        }

        const allKeys = Object.entries(vCols)
          .filter(([columnDisplay, cards]) => requiredColumnsSet.has(columnDisplay) && Array.isArray(cards))
          .flatMap(([columnDisplay, cards]) =>
            cards.map((_, i) => `textArea-${columnDisplay}_${i + 1}`),
          );

        const invalidKeys = getInvalidPostsortKeys(allKeys, allCommentsObj, {
          minWordCountRequired,
          minWordCountValue,
        });

        if (invalidKeys.length > 0) {
          setShowPostsortCommentHighlighting(true);
          setTriggerPostsortPreventNavModal(true);
          return false;
        }
      }
      return true;
    }

    if (currentPage === "survey") {
      const settings = useSettingsStore.getState();
      const complete = checkSurveyNavigation(
        settings.surveyQuestionObjArray,
        settings.configObj?.requiredAnswersObj,
      );
      setCheckRequiredQuestionsComplete(!complete);
      setTriggerSurveyPreventNavModal(!complete);
      return complete;
    }

    // for pages without checks
    return true;
  };

  return (
    <GoNextButton
      {...rest} // `children` is just another prop!
      type={rest.type ?? "button"}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        const goToNextPage = checkForNextPageConditions(
          allowUnforcedSorts,
          presortFinished,
        );
        if (goToNextPage) {
          history.push(to);
        }
      }}
      tabIndex={rest.tabIndex ?? 0}
    />
  );
};
export default withRouter(NextButton);

// NextButton.defaultProps = {
//   to: "/",
//   onClick: () => {},
// };

NextButton.propTypes = {
  to: PropTypes.string,
  onClick: PropTypes.func,
  history: PropTypes.object.isRequired,
  location: PropTypes.object,
  match: PropTypes.object,
  staticContext: PropTypes.object,
  // ⬆ filtering out props that `button` doesn’t know what to do with.
  rest: PropTypes.object,
};

const GoNextButton = styled.button`
  border-color: #2e6da4;
  color: white;
  font-size: 0.8em;
  font-weight: bold;
  padding: 0.5em;
  border-radius: 3px;
  text-decoration: none;
  width: auto;
  justify-self: right;
  margin-right: 35px;
  display: flex;
  align-items: center;
  user-select: none;
  justify-content: center;
  background-color: ${({ theme, active }) =>
    active ? theme.secondary : theme.primary};

  &:hover {
    background-color: ${({ theme }) => theme.secondary};
  }

  &:focus {
    background-color: ${({ theme }) => theme.focus};
  }
`;
