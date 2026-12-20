import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import LowCards from "./LowCards";
import LowCards2 from "./LowCards2";
import HighCards from "./HighCards";
import HighCards2 from "./HighCards2";
import styled from "styled-components";
import calculateTimeOnPage from "../../utilities/calculateTimeOnPage";
import decodeHTML from "../../utilities/decodeHTML";
import ReactHtmlParser from "html-react-parser";
import PostsortHelpModal from "./PostsortHelpModal";
import useSettingsStore from "../../globalState/useSettingsStore";
import useStore from "../../globalState/useStore";
import PromptUnload from "../../utilities/PromptUnload";
import PostsortPreventNavModal from "./PostsortPreventNavModal";
import getPostsortRequiredColumns from "../../utilities/getPostsortRequiredColumns";
import {
  buildPostsortProjection,
  loadPostsortArchive,
  persistPostsortSnapshot,
  readStorageObject,
  updateCompletionChecks,
  withCardComment,
} from "../../utilities/postsortCommentStorage";

/* eslint react/prop-types: 0 */

const getLangObj = (state) => state.langObj;
const getConfigObj = (state) => state.configObj;
const getMapObj = (state) => state.mapObj;
const getSetProgressScore = (state) => state.setProgressScore;
const getCardHeightPostsort = (state) => state.cardHeightPostsort;
const getCardFontSizePostsort = (state) => state.cardFontSizePostsort;
const getSetCurrentPage = (state) => state.setCurrentPage;
const getSetDisplayNextButton = (state) => state.setDisplayNextButton;

const commitSnapshot = (nextArchive, nextProjection) => {
  persistPostsortSnapshot(nextArchive, nextProjection);
  const { postsortCommentCheckObj, setPostsortCommentCheckObj } =
    useStore.getState();
  const nextChecks = updateCompletionChecks(
    postsortCommentCheckObj,
    nextProjection.checks,
  );
  if (
    JSON.stringify(postsortCommentCheckObj ?? {}) !== JSON.stringify(nextChecks)
  ) {
    setPostsortCommentCheckObj(nextChecks);
  }
};

const PostSort = () => {
  const [initialArchive] = useState(() => {
    try {
      return { archive: loadPostsortArchive(), error: "" };
    } catch (error) {
      console.error("Unable to load postsort comments.", error);
      return {
        archive: null,
        error:
          "Saved comments could not be loaded. Please do not continue until this is resolved.",
      };
    }
  });
  const [archive, setArchive] = useState(initialArchive.archive);
  const archiveRef = useRef(initialArchive.archive);
  const [saveError, setSaveError] = useState(initialArchive.error);

  // GLOBAL STATE
  const langObj = useSettingsStore(getLangObj);
  const mapObj = useSettingsStore(getMapObj);
  const configObj = useSettingsStore(getConfigObj);
  const setProgressScore = useStore(getSetProgressScore);
  let cardHeightPostsort = useStore(getCardHeightPostsort);
  let cardFontSizePostsort = useStore(getCardFontSizePostsort);
  const setCurrentPage = useStore(getSetCurrentPage);
  const setDisplayNextButton = useStore(getSetDisplayNextButton);

  // PERSISTENT STATE
  // The previous card components rendered sortColumns. Make that the
  // authoritative source for both the parent and its four card groups.
  let columnStatements;
  let sortDataError = "";
  try {
    columnStatements =
      localStorage.getItem("sortColumns") !== null
        ? readStorageObject("sortColumns")
        : readStorageObject("columnStatements");
  } catch (error) {
    console.error("Unable to load the current sort.", error);
    sortDataError = "The current sort could not be loaded.";
  }
  let cardFontSizePersist = +JSON.parse(
    localStorage.getItem("fontSizePostsort"),
  );
  let cardHeightPersist = +JSON.parse(
    localStorage.getItem("cardHeightPostsort"),
  );

  if (cardFontSizePersist) {
    cardFontSizePostsort = cardFontSizePersist;
  }

  if (cardHeightPersist) {
    cardHeightPostsort = cardHeightPersist;
  }

  const headerBarColor = configObj.headerBarColor;
  const postsortInstructions =
    ReactHtmlParser(decodeHTML(langObj.postsortInstructions)) || "";

  const startTimeRef = useRef(null);
  useEffect(() => {
    startTimeRef.current = Date.now();
    const setStateAsync = async () => {
      await setCurrentPage("postsort");
      localStorage.setItem("currentPage", "postsort");
      await setProgressScore(50);
    };
    setStateAsync();
    return () => {
      calculateTimeOnPage(startTimeRef.current, "postsortPage", "postsortPage");
    };
  }, [setCurrentPage, setProgressScore]);

  // pull data from localStorage
  const columnWidth = 250;

  const titleText = ReactHtmlParser(decodeHTML(langObj.postsortHeader)) || "";
  const agree = ReactHtmlParser(decodeHTML(langObj.postsortAgreement)) || "";
  const placedOn = ReactHtmlParser(decodeHTML(langObj.postsortPlacedOn)) || "";
  const disagree =
    ReactHtmlParser(decodeHTML(langObj.postsortDisagreement)) || "";
  const placeholder = langObj.placeholder;

  const { agreeColDisp1, agreeColDisp2, disagreeColDisp1, disagreeColDisp2 } =
    getPostsortRequiredColumns(mapObj, configObj);

  const postsortAgreeColDisp1 = agreeColDisp1;
  const postsortAgreeColDisp2 = agreeColDisp2;
  const showSecondPosColumn =
    configObj.showSecondPosColumn === true ||
    configObj.showSecondPosColumn === "true";
  const postsortDisagreeColDisp1 = disagreeColDisp1;
  const postsortDisagreeColDisp2 = disagreeColDisp2;
  const showSecondNegColumn =
    configObj.showSecondNegColumn === true ||
    configObj.showSecondNegColumn === "true";

  const agreeObj = {};
  agreeObj.agreeText = agree;
  agreeObj.columnDisplay = [postsortAgreeColDisp1];
  agreeObj.columnDisplay2 = [postsortAgreeColDisp2];
  agreeObj.displaySecondColumn = showSecondPosColumn;
  agreeObj.placeholder = placeholder;
  agreeObj.placedOn = placedOn;

  const disagreeObj = {};
  disagreeObj.disagreeText = disagree;
  disagreeObj.columnDisplay = [postsortDisagreeColDisp1];
  disagreeObj.columnDisplay2 = [postsortDisagreeColDisp2];
  disagreeObj.displaySecondColumn = showSecondNegColumn;
  disagreeObj.placeholder = placeholder;
  disagreeObj.placedOn = placedOn;

  const highCards = columnStatements?.vCols?.[agreeObj.columnDisplay];
  const highCards2 = columnStatements?.vCols?.[agreeObj.columnDisplay2];
  const lowCards = columnStatements?.vCols?.[disagreeObj.columnDisplay];
  const lowCards2 = columnStatements?.vCols?.[disagreeObj.columnDisplay2];

  const cardGroups = [
    { prefix: "hc", column: String(agreeObj.columnDisplay), cards: highCards },
    ...(showSecondPosColumn
      ? [
          {
            prefix: "hc2",
            column: String(agreeObj.columnDisplay2),
            cards: highCards2,
          },
        ]
      : []),
    ...(showSecondNegColumn
      ? [
          {
            prefix: "lc2",
            column: String(disagreeObj.columnDisplay2),
            cards: lowCards2,
          },
        ]
      : []),
    {
      prefix: "lc",
      column: String(disagreeObj.columnDisplay),
      cards: lowCards,
    },
  ];

  // Compare layouts by identity and order, not array references from JSON.parse.
  const validLayout =
    !sortDataError &&
    cardGroups.every(
      ({ cards }) =>
        Array.isArray(cards) && cards.every((card) => card?.id != null),
    );
  const layoutJSON = validLayout
    ? JSON.stringify(
        cardGroups.map(({ prefix, column, cards }) => ({
          prefix,
          column,
          cardIds: cards.map((card) => String(card.id)),
        })),
      )
    : null;
  const layout = useMemo(
    () => (layoutJSON === null ? null : JSON.parse(layoutJSON)),
    [layoutJSON],
  );
  const commentsByCardId = archive?.byCardId ?? {};
  const projection = useMemo(
    () =>
      layout && archive
        ? buildPostsortProjection(layout, archive.byCardId)
        : null,
    [layout, archive],
  );

  // Sync before the next paint whenever the participant returns with
  // different cards, restores a previous layout, or changes a comment.
  useLayoutEffect(() => {
    if (!archive || !projection) {
      setDisplayNextButton(false);
      return;
    }
    try {
      commitSnapshot(archive, projection);
      setSaveError("");
      setDisplayNextButton(true);
    } catch (error) {
      console.error("Unable to synchronize postsort comments.", error);
      setSaveError(
        "Your comments could not be saved. Please try again before continuing.",
      );
      setDisplayNextButton(false);
    }
  }, [archive, projection, setDisplayNextButton]);

  const handleCommentChange = (cardId, value) => {
    if (!archiveRef.current || !layout) return;
    const nextArchive = withCardComment(archiveRef.current, cardId, value);

    // Keep the original input, including spaces and punctuation, in the
    // archive. Only the existing results format uses sanitized text.
    archiveRef.current = nextArchive;
    setArchive(nextArchive);

    try {
      commitSnapshot(
        nextArchive,
        buildPostsortProjection(layout, nextArchive.byCardId),
      );
      setSaveError("");
      setDisplayNextButton(true);
    } catch (error) {
      console.error("Unable to save postsort comment.", error);
      setSaveError(
        "Your comments could not be saved. Please try again before continuing.",
      );
      setDisplayNextButton(false);
    }
  };

  const visibleError =
    saveError ||
    sortDataError ||
    (!validLayout
      ? "The current post-sort card groups could not be loaded."
      : "");

  return (
    <div>
      <PromptUnload />
      <PostsortHelpModal />
      <PostsortPreventNavModal />
      <SortTitleBar background={headerBarColor}>{titleText}</SortTitleBar>
      <CardsContainer>
        <PostsortInstructions>{postsortInstructions}</PostsortInstructions>
        {visibleError && <p role="alert">{visibleError}</p>}
        {archive && projection && (
          <>
            <HighCards
              agreeObj={agreeObj}
              height={cardHeightPostsort}
              cardFontSize={cardFontSizePostsort}
              width={columnWidth}
              highCards={highCards}
              commentsByCardId={commentsByCardId}
              activeComments={projection.comments}
              onCommentChange={handleCommentChange}
            />
            {agreeObj.displaySecondColumn && (
              <HighCards2
                agreeObj={agreeObj}
                height={cardHeightPostsort}
                cardFontSize={cardFontSizePostsort}
                width={columnWidth}
                highCards2={highCards2}
                commentsByCardId={commentsByCardId}
                activeComments={projection.comments}
                onCommentChange={handleCommentChange}
              />
            )}
            {disagreeObj.displaySecondColumn && (
              <LowCards2
                disagreeObj={disagreeObj}
                height={cardHeightPostsort}
                cardFontSize={cardFontSizePostsort}
                width={columnWidth}
                lowCards2={lowCards2}
                commentsByCardId={commentsByCardId}
                activeComments={projection.comments}
                onCommentChange={handleCommentChange}
              />
            )}
            <LowCards
              disagreeObj={disagreeObj}
              height={cardHeightPostsort}
              cardFontSize={cardFontSizePostsort}
              width={columnWidth}
              lowCards={lowCards}
              commentsByCardId={commentsByCardId}
              activeComments={projection.comments}
              onCommentChange={handleCommentChange}
            />
          </>
        )}
      </CardsContainer>
    </div>
  );
};

export default PostSort;

const CardsContainer = styled.div`
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  width: 100%;
  padding-bottom: 150px;
  margin-top: 50px;
`;

const SortTitleBar = styled.div`
  width: 100vw;
  padding-left: 1.5vw;
  padding-right: 1.5vw;
  padding-top: 5px;
  min-height: 50px;
  background-color: ${(props) => props.background};
  display: flex;
  justify-content: center;
  align-items: center;
  user-select: none;
  color: white;
  font-weight: bold;
  font-size: 28px;
  position: fixed;
  top: 0;
`;

const PostsortInstructions = styled.div`
  display: flex;
  justify-self: center;
  align-self: center;
  margin-top: 30px;
  text-align: center;
  user-select: none;
  color: black;
  font-size: 2vh;
  font-weight: normal;
  max-width: 1100px;
`;
