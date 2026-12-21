// ** opt. 2024-12-21 **

import { useEffect, useRef, useCallback } from "react";
import styled from "styled-components";

import useStore from "../../globalState/useStore";
import useSettingsStore from "../../globalState/useSettingsStore";

import MobileSortSwapModal from "./MobileSortSwapModal";
import SortTitleBar from "./mobileSortComponents/SortTitleBar";
import SortStatementsContainer from "./mobileSortComponents/SortStatementContainer";
import OrientationMessage from "./mobileSortComponents/OrientationMessage";
import ExpandViewMessage from "./mobileSortComponents/ExpandViewMessage";
import { useEmojiArrays } from "./mobileSortHooks/useEmojiArrays";
import { useSortLogic } from "./mobileSortHooks/useSortLogic";
import { useTextLocalization } from "./mobileSortHooks/useTextLocalization";

import MobileModal from "../../utilities/MobileModal";
import useScreenOrientation from "../../utilities/useScreenOrientation";
import { readStoredJSON, positiveSize } from "./mobileSortUtils";
import calculateTimeOnPage from "../../utilities/calculateTimeOnPage";

// Store selectors
const getSetCurrentPage = (state) => state.setCurrentPage;
const getSetProgressScore = (state) => state.setProgressScore;
const getMapObj = (state) => state.mapObj;
const getConfigObj = (state) => state.configObj;
const getMobileSortFontSize = (state) => state.mobileSortFontSize;
const getMobileSortViewSize = (state) => state.mobileSortViewSize;
const getSetTriggerMobileSortSwapModal = (state) => state.setTriggerMobileSortSwapModal;
const getLangObj = (state) => state.langObj;
const getSetHasScrolledToBottomSort = (state) => state.setHasScrolledToBottomSort;
const getTriggerHelpModal = (state) => state.triggerMobileSortHelpModal;
const getSetTriggerHelpModal = (state) => state.setTriggerMobileSortHelpModal;
const getTriggerScrollBottomModal = (state) => state.triggerMobileSortScrollBottomModal;
const getSetTriggerScrollBottomModal = (state) => state.setTriggerMobileSortScrollBottomModal;

const MobileSort = () => {
  const setCurrentPage = useStore(getSetCurrentPage);
  const setProgressScore = useStore(getSetProgressScore);
  const mapObj = useSettingsStore(getMapObj);
  const langObj = useSettingsStore(getLangObj);
  const configObj = useSettingsStore(getConfigObj);
  const mobileSortFontSize = useStore(getMobileSortFontSize);
  const mobileSortViewSize = useStore(getMobileSortViewSize);
  const setTriggerMobileSortSwapModal = useStore(getSetTriggerMobileSortSwapModal);
  const setHasScrolledToBottomSort = useStore(getSetHasScrolledToBottomSort);
  const triggerHelpModal = useStore(getTriggerHelpModal);
  const setTriggerHelpModal = useStore(getSetTriggerHelpModal);
  const triggerScrollBottomModal = useStore(getTriggerScrollBottomModal);
  const setTriggerScrollBottomModal = useStore(getSetTriggerScrollBottomModal);

  const screenOrientation = useScreenOrientation();

  // Custom hooks
  const { displayArray } = useEmojiArrays(mapObj);
  const textLocalization = useTextLocalization(langObj);

  const {
    sortArray1,
    targetArray,
    partitionArray,
    characteristicsArray,
    mobileColHeaders,
    columnColors,
    hasValidSort,
    isUnforcedSorting,
    handleCardSelected,
    handleStatementSwap,
    clearSelected,
    handleOnClickUp,
    handleOnClickDown,
  } = useSortLogic(mapObj, displayArray, configObj);

  // Preserve stored participant preferences; fall back to the live store.
  const persistedMobileSortFontSize = positiveSize(
    readStoredJSON("m_FontSizeObject", {})?.sort,
    positiveSize(mobileSortFontSize, 2.5),
  );
  const persistedMobileSortViewSize = positiveSize(
    readStoredJSON("m_ViewSizeObject", {})?.sort,
    positiveSize(mobileSortViewSize, 65),
  );

  const startTimeRef = useRef(null);
  useEffect(() => {
    startTimeRef.current = Date.now();
    setCurrentPage("sort");
    try {
      localStorage.setItem("currentPage", "sort");
    } catch (error) {
      console.error("Unable to save the current page", error);
    }
    setProgressScore(20);
    return () => {
      calculateTimeOnPage(startTimeRef.current, "sortPage", "sortPage");
    };
  }, [setCurrentPage, setProgressScore]);

  const triggerHelp = () => setTriggerHelpModal(true);

  // The comparison is inexpensive; no debounced or stale events are needed.
  // The child also calls this on initial layout and size/content changes.
  const hasReachedBottomRef = useRef(false);
  const handleScroll = useCallback(
    (container) => {
      if (!hasValidSort || !container || container.clientHeight <= 0 || hasReachedBottomRef.current) return;
      const distance = container.scrollHeight - container.scrollTop - container.clientHeight;
      if (distance <= 2) {
        hasReachedBottomRef.current = true;
        setHasScrolledToBottomSort(true);
      }
    },
    [hasValidSort, setHasScrolledToBottomSort],
  );

  const isLandscape = screenOrientation?.startsWith("landscape");
  useEffect(() => {
    if (isLandscape) {
      setTriggerMobileSortSwapModal(false);
      clearSelected();
    }
  }, [isLandscape, setTriggerMobileSortSwapModal, clearSelected]);

  if (isLandscape) {
    return <OrientationMessage text={textLocalization.screenOrientationText} />;
  }

  return (
    <Container>
      <SortTitleBar
        background={configObj.headerBarColor}
        conditionsOfInstruction={textLocalization.conditionsOfInstruction}
        onHelpClick={triggerHelp}
      />

      <MobileModal
        head={textLocalization.helpModalHead}
        text={textLocalization.helpModalText}
        trigger={triggerHelpModal}
        setTrigger={setTriggerHelpModal}
        showArrow={true}
        height={"450px"}
      />

      <MobileModal
        head={textLocalization.scrollBottomModalHead}
        text={textLocalization.scrollBottomModalText}
        trigger={triggerScrollBottomModal}
        setTrigger={setTriggerScrollBottomModal}
        showArrow={false}
        height={"150px"}
      />

      <MobileSortSwapModal
        clearSelected={clearSelected}
        targetArray={targetArray}
        handleStatementSwap={handleStatementSwap}
      />

      {!hasValidSort && <p role="alert">Unable to load the sorting data. Please contact the study administrator.</p>}
      <SortStatementsContainer
        partitionArray={partitionArray}
        characteristicsArray={characteristicsArray}
        mobileColHeaders={mobileColHeaders}
        columnColors={columnColors}
        isUnforcedSorting={isUnforcedSorting}
        totalItems={sortArray1.length}
        mobileSortFontSize={mobileSortFontSize}
        mobileSortViewSize={mobileSortViewSize}
        persistedMobileSortFontSize={persistedMobileSortFontSize}
        persistedMobileSortViewSize={persistedMobileSortViewSize}
        onCardSelected={handleCardSelected}
        onClickUp={handleOnClickUp}
        onClickDown={handleOnClickDown}
        onScroll={handleScroll}
      />

      <ExpandViewMessage text={textLocalization.expandViewMessage} />
    </Container>
  );
};

export default MobileSort;

const Container = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100vw;
  height: 100vh;
  height: 100dvh;
  box-sizing: border-box;
  user-select: none;
  background-color: #f3f4f6;
`;
