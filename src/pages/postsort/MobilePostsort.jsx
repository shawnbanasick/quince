// ** opt. 2024-12-21 **

import { useEffect, useMemo, useRef, useState } from "react";
import styled from "styled-components";
import ReactHtmlParser from "html-react-parser";

import useStore from "../../globalState/useStore";
import useSettingsStore from "../../globalState/useSettingsStore";

import HelpSymbol from "../../assets/helpSymbol.svg?react";
import { useEmojiArrays } from "../sort/mobileSortHooks/useEmojiArrays";
import MobilePostsortCard from "./MobilePostsortCard";
import MobilePostsortHelpModal from "./MobilePostsortHelpModal";
import MobilePostsortPreventNavModal from "./MobilePostsortPreventNavModal";

import decodeHTML from "../../utilities/decodeHTML";
import useScreenOrientation from "../../utilities/useScreenOrientation";
import calculateTimeOnPage from "../../utilities/calculateTimeOnPage";
import {
  buildPostsortSnapshot,
  clearPendingPostsortWrite,
  getPostsortCards,
  getPostsortValidation,
  isEnabled,
  persistPostsort,
  readPostsortDrafts,
  readStored,
  resultKey,
} from "./mobilePostsortState";

const parse = (value) => ReactHtmlParser(decodeHTML(String(value ?? "")));
const settingValue = (value) => (Array.isArray(value) ? value[0] : value);
const positiveSize = (...values) => {
  for (const value of values) {
    const number = Number(value);
    if (Number.isFinite(number) && number > 0) return number;
  }
  return 1;
};

function PostsortForm({ cards, configObj, mapObj, langObj, emojiArray, size, landscape }) {
  const highlight = useStore((state) => state.showPostsortCommentHighlighting);
  const [drafts, setDrafts] = useState(() => readPostsortDrafts(cards));
  const draftsRef = useRef(drafts);
  const [saveError, setSaveError] = useState(false);
  const { required, minimum } = getPostsortValidation(configObj);
  const snapshot = useMemo(() => buildPostsortSnapshot(cards, drafts, configObj), [cards, drafts, configObj]);

  useEffect(() => {
    // Rebuild legacy response/validation keys with all expected IDs on
    // entry/config changes, retaining restored comments.
    const result = persistPostsort(cards, draftsRef.current, configObj);
    setSaveError(!result.saved);
  }, [cards, configObj]);

  useEffect(() => () => clearPendingPostsortWrite(), []);

  const handleChange = ({ target }) => {
    const next = { ...draftsRef.current, [target.statementId]: target.value };
    draftsRef.current = next;
    setDrafts(next);
    // No debounce: persist before a subsequent Next click or refresh.
    const result = persistPostsort(cards, next, configObj);
    setSaveError(!result.saved);
  };

  const display = {
    numbers: isEnabled(settingValue(mapObj.useColLabelNumsPostsort)),
    text: isEnabled(settingValue(mapObj.useColLabelTextPostsort)),
    emojis: isEnabled(settingValue(mapObj.useColLabelEmojiPostsort)),
  };

  if (landscape) return null;
  return (
    <>
      {saveError && (
        <ErrorMessage role="alert">
          {parse(
            langObj.mobilePostsortSaveError ?? "Your comments could not be saved. Please try again before continuing.",
          )}
          <button
            type="button"
            onClick={() => setSaveError(!persistPostsort(cards, draftsRef.current, configObj).saved)}
          >
            {langObj.retry ?? "Retry"}
          </button>
        </ErrorMessage>
      )}
      <InnerContainer $viewSize={size.view} $fontSize={size.font}>
        {cards.map((card) => (
          <MobilePostsortCard
            key={String(card.id)}
            card={card}
            emoji={emojiArray.displayArray?.[card.emojiIndex]}
            display={display}
            value={drafts[card.id] ?? ""}
            required={required}
            highlight={highlight}
            validation={snapshot.validation}
            minimum={minimum}
            placeholder={langObj.placeholder}
            onChange={handleChange}
          />
        ))}
      </InnerContainer>
      <BoxSizeMessage>{parse(langObj.expandViewMessage)}</BoxSizeMessage>
    </>
  );
}

export default function MobilePostsort() {
  const setCurrentPage = useStore((state) => state.setCurrentPage);
  const setProgressScore = useStore((state) => state.setProgressScore);
  const fontSize = useStore((state) => state.mobilePostsortFontSize);
  const viewSize = useStore((state) => state.mobilePostsortViewSize);
  const openHelp = useStore((state) => state.setTriggerMobilePostsortHelpModal);
  const langObj = useSettingsStore((state) => state.langObj);
  const mapObj = useSettingsStore((state) => state.mapObj);
  const configObj = useSettingsStore((state) => state.configObj);
  const orientation = useScreenOrientation();
  const landscape = typeof orientation === "string" && orientation.startsWith("landscape");
  const emojiArray = useEmojiArrays(mapObj);
  const cards = useMemo(() => getPostsortCards(mapObj, configObj), [mapObj, configObj]);

  const size = {
    font: positiveSize(fontSize, readStored("m_FontSizeObject")?.postsort, 2),
    view: positiveSize(viewSize, readStored("m_ViewSizeObject")?.postsort, 65),
  };

  useEffect(() => {
    const start = Date.now();
    setCurrentPage("postsort");
    try {
      localStorage.setItem("currentPage", "postsort");
    } catch (error) {
      console.error("Unable to save current page", error);
    }
    setProgressScore(20);
    return () => {
      calculateTimeOnPage(start, "postsortPage", "postsortPage");
    };
  }, [setCurrentPage, setProgressScore]);

  // Keep the form mounted on orientation changes so its drafts survive.
  return (
    <Container>
      {landscape ? (
        <OrientationDiv>
          <h1>{parse(langObj.screenOrientationText)}</h1>
        </OrientationDiv>
      ) : (
        <>
          <SortTitleBar $background={configObj.headerBarColor}>
            {parse(langObj.mobilePostsortSortbarText)}
            <HelpButton type="button" aria-label={langObj.helpButtonLabel ?? "Help"} onClick={() => openHelp(true)}>
              <HelpSymbol aria-hidden="true" />
            </HelpButton>
          </SortTitleBar>
          <MobilePostsortPreventNavModal />
          <MobilePostsortHelpModal />
          {!cards && (
            <ErrorMessage role="alert">
              {parse(
                langObj.mobilePostsortDataError ??
                  "The sort data could not be restored. Please return to the sort page and try again.",
              )}
            </ErrorMessage>
          )}
        </>
      )}
      {cards && (
        <PostsortForm
          key={JSON.stringify(cards.map((card) => resultKey(card)))}
          cards={cards}
          configObj={configObj}
          mapObj={mapObj}
          langObj={langObj}
          emojiArray={emojiArray}
          size={size}
          landscape={landscape}
        />
      )}
    </Container>
  );
}

const SortTitleBar = styled.div`
  display: flex;
  width: 100%;
  box-sizing: border-box;
  padding: 5px 1.5vw 5px 10px;
  min-height: 30px;
  background-color: ${(props) => props.$background};
  justify-content: space-between;
  align-items: center;
  color: white;
  font-weight: bold;
  font-size: 4.5vw;
  user-select: none;
`;
const HelpButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 44px;
  min-height: 44px;
  border: 0;
  background: transparent;
  cursor: pointer;
  color: inherit;
  & svg {
    width: 20px;
    height: 20px;
  }
  &:focus-visible {
    outline: 2px solid currentColor;
  }
`;
const InnerContainer = styled.div`
  display: flex;
  box-sizing: border-box;
  margin-top: 10px;
  flex-wrap: wrap;
  gap: 15px;
  justify-content: center;
  align-items: flex-start;
  align-content: flex-start;
  font-size: ${(props) => `${props.$fontSize}vh`};
  color: ${(props) => props.theme.mobileText};
  background-color: #e5e5e5;
  width: 90vw;
  height: ${(props) => `${props.$viewSize}vh`};
  min-height: 0;
  border-radius: 5px;
  text-align: center;
  overflow-x: hidden;
  overflow-y: auto;
  padding: 10px 0;
  border: 1px solid black;
`;
const Container = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  height: 100vh;
  height: 100dvh;
  background-color: #f3f4f6;
`;
const OrientationDiv = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  color: ${(props) => props.theme.mobileText};
  width: 100%;
  height: 100%;
  text-align: center;
`;
const BoxSizeMessage = styled.div`
  text-align: center;
  font-size: 1.5vh;
  font-weight: bold;
  margin-top: 10px;
  width: 80vw;
  user-select: none;
`;
const ErrorMessage = styled.div`
  width: 90vw;
  box-sizing: border-box;
  padding: 10px;
  color: #8b0000;
  background: #fff3f3;
  text-align: center;
  & button {
    margin-inline-start: 8px;
  }
`;
