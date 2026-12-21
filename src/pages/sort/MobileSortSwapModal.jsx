// ** opt. 2024-12-21 **

import { useCallback, useEffect, useRef, useState } from "react";
import ReactModal from "react-modal";
import styled from "styled-components";
import ReactHtmlParser from "html-react-parser";

import useSettingsStore from "../../globalState/useSettingsStore";
import useStore from "../../globalState/useStore";

import decodeHTML from "../../utilities/decodeHTML";
import SwapArrows from "../../assets/swapArrow.svg?react";
import { useEmojiArrays } from "./mobileSortHooks/useEmojiArrays";
import { getColumnLabelOptions, numericValue, positiveSize } from "./mobileSortUtils";

const getLangObj = (state) => state.langObj;
const getMapObj = (state) => state.mapObj;
const getTriggerModal = (state) => state.triggerMobileSortSwapModal;
const getSetTriggerModal = (state) => state.setTriggerMobileSortSwapModal;

const localized = (value, fallback = "") => ReactHtmlParser(decodeHTML(String(value ?? fallback)) ?? "") || fallback;

const ModalCard = ({ card, mapObj, displayArray, visibility }) => {
  const { shouldDisplayNums, shouldDisplayText, shouldDisplayEmojis } = visibility;
  const index = (mapObj?.qSortHeaderNumbers ?? []).findIndex(
    (value) => numericValue(value) === numericValue(card.groupNumber),
  );
  const emoji = displayArray[index];

  return (
    <StatementBox $color={card.color} $fontSize={positiveSize(card.fontSize, 2.5)}>
      {(shouldDisplayNums || shouldDisplayText || (shouldDisplayEmojis && emoji)) && (
        <NumberContainer>
          {shouldDisplayEmojis && emoji && <EmojiDiv aria-hidden="true">{emoji}</EmojiDiv>}
          {shouldDisplayNums && <HeaderNumber>{card.groupNumber}</HeaderNumber>}
          {shouldDisplayText && <HeaderText>{card.header}</HeaderText>}
          {shouldDisplayEmojis && emoji && <EmojiDiv aria-hidden="true">{emoji}</EmojiDiv>}
        </NumberContainer>
      )}
      <CardDiv>{card.statement}</CardDiv>
    </StatementBox>
  );
};

const MobileSortSwapModal = ({ targetArray, clearSelected, handleStatementSwap }) => {
  const langObj = useSettingsStore(getLangObj);
  const mapObj = useSettingsStore(getMapObj);
  const triggerModal = useStore(getTriggerModal);
  const setTriggerModal = useStore(getSetTriggerModal);
  const { displayArray } = useEmojiArrays(mapObj);
  const visibility = getColumnLabelOptions(mapObj);
  const [showSuccess, setShowSuccess] = useState(false);
  const swapInProgress = useRef(false);
  const closeTimerRef = useRef(null);

  const validSelection =
    Array.isArray(targetArray) &&
    targetArray.length === 2 &&
    targetArray.every((card) => card && card.id != null && Number.isInteger(card.index) && card.index >= 0) &&
    targetArray[0].id !== targetArray[1].id &&
    targetArray[0].index !== targetArray[1].index;
  const cards = validSelection ? [...targetArray].sort((a, b) => a.index - b.index) : [];

  const cancelTimer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const onCloseModal = useCallback(() => {
    cancelTimer();
    setTriggerModal(false);
    clearSelected();
    setShowSuccess(false);
    swapInProgress.current = false;
  }, [cancelTimer, setTriggerModal, clearSelected]);

  useEffect(() => cancelTimer, [cancelTimer]);

  useEffect(() => {
    if (!triggerModal) {
      cancelTimer();
      setShowSuccess(false);
      swapInProgress.current = false;
    } else if (!validSelection && !showSuccess && !swapInProgress.current) {
      // Avoid leaving a global modal trigger set with no valid pair.
      onCloseModal();
    }
  }, [triggerModal, validSelection, showSuccess, cancelTimer, onCloseModal]);

  const handleSwap = () => {
    if (!triggerModal || !validSelection || swapInProgress.current) return;
    swapInProgress.current = true;
    // The hook validates the actual statements still occupying both indices.
    try {
      if (handleStatementSwap(cards[0].index, cards[1].index) !== true) {
        onCloseModal();
        return;
      }
    } catch (error) {
      console.error("Unable to swap mobile sort statements", error);
      onCloseModal();
      return;
    }
    setShowSuccess(true);
    cancelTimer();
    closeTimerRef.current = setTimeout(onCloseModal, 2000);
  };

  const swapModalHead = localized(langObj?.mobileSortSwapModalHead, "Swap statements");
  const okButtonText = localized(langObj?.mobileSortSwapModalConfirmButton, "Confirm");
  const cancelButtonText = localized(langObj?.mobileModalButtonCancel, "Cancel");
  const swapSuccessMessage = localized(langObj?.mobileSortSwapModalSuccessMessage, "Statements swapped");

  return (
    <ReactModal
      id="sortSwapModal"
      isOpen={triggerModal && (validSelection || showSuccess)}
      onRequestClose={onCloseModal}
      shouldCloseOnOverlayClick
      shouldCloseOnEsc
      style={customStyles}
      overlayClassName="Overlay"
      contentLabel="Swap statements"
      aria={showSuccess ? {} : { labelledby: "sortSwapModalTitle" }}
      ariaHideApp={false}
    >
      <CloseDiv>
        <CloseButton type="button" aria-label="Close" onClick={onCloseModal}>
          X
        </CloseButton>
      </CloseDiv>
      <AllContentDiv>
        {showSuccess ? (
          <SuccessMessageDiv role="status" aria-live="polite">
            {swapSuccessMessage}
          </SuccessMessageDiv>
        ) : validSelection ? (
          <>
            <ModalHeader id="sortSwapModalTitle">
              {swapModalHead}
              <hr />
            </ModalHeader>
            <ModalCard card={cards[0]} mapObj={mapObj} displayArray={displayArray} visibility={visibility} />
            <SwapArrows aria-hidden="true" style={{ height: "50px", flexShrink: 0 }} />
            <ModalCard card={cards[1]} mapObj={mapObj} displayArray={displayArray} visibility={visibility} />
            <ButtonContainer>
              <ModalButton type="button" onClick={onCloseModal}>
                {cancelButtonText}
              </ModalButton>
              <ModalButton type="button" onClick={handleSwap} disabled={!validSelection}>
                {okButtonText}
              </ModalButton>
            </ButtonContainer>
          </>
        ) : null}
      </AllContentDiv>
    </ReactModal>
  );
};

export default MobileSortSwapModal;

const customStyles = {
  content: {
    display: "flex",
    top: "50%",
    left: "50%",
    right: "auto",
    bottom: "auto",
    transform: "translate(-50%, -50%)",
    flexDirection: "column",
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderRadius: "10px",
    padding: "0px 0px 10px",
    width: "90vw",
    boxSizing: "border-box",
    height: "fit-content",
    maxHeight: "80vh",
    overflowY: "auto",
    WebkitOverflowScrolling: "touch",
  },
};

const ModalHeader = styled.div`
  font-size: 24px;
  line-height: 1.42;
  padding: 5px 5px 10px;
  color: ${({ theme }) => theme.mobileText};
  overflow-wrap: anywhere;
  hr {
    color: black;
  }
`;

const AllContentDiv = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  gap: 10px;
  padding: 0 10px;
  box-sizing: border-box;
  flex-shrink: 0;
`;

const ButtonContainer = styled.div`
  display: flex;
  gap: 12px;
  width: 100%;
  justify-content: space-around;
  margin: 12px 0 6px;
`;

const ModalButton = styled.button`
  flex: 1;
  max-width: 180px;
  min-width: 0;
  min-height: 44px;
  padding: 7px 10px;
  border-radius: 5px;
  background: #337ab7;
  border: 1px solid #2e6da4;
  color: white;
  font-family: inherit;
  font-weight: bold;
  font-size: 1.1rem;
  overflow-wrap: anywhere;
  cursor: pointer;
  &:disabled {
    opacity: 0.55;
    cursor: default;
  }
`;

const StatementBox = styled.div`
  display: flex;
  flex-direction: column;
  align-self: center;
  background-color: ${({ $color }) => $color};
  width: 100%;
  box-sizing: border-box;
  min-width: 0;
  font-size: ${({ $fontSize }) => `max(12px, ${$fontSize}vh)`};
  font-size: ${({ $fontSize }) => `max(12px, ${$fontSize}dvh)`};
  border-radius: 3px;
  text-align: center;
  border: 1px solid black;
`;

const NumberContainer = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: 6px;
  padding: 5px;
  min-height: 25px;
  border-bottom: 1px solid black;
  box-sizing: border-box;
`;

const CardDiv = styled.div`
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-height: 78px;
  padding: 15px 10px;
  box-sizing: border-box;
  overflow-wrap: anywhere;
`;

const CloseButton = styled.button`
  background-color: red;
  color: white;
  border: none;
  border-radius: 0 10px 0 5px;
  width: 44px;
  min-height: 44px;
  font-size: 16px;
  cursor: pointer;
  &:hover {
    background-color: #555;
  }
`;

const CloseDiv = styled.div`
  display: flex;
  justify-content: flex-end;
  width: 100%;
  flex-shrink: 0;
`;

const EmojiDiv = styled.span`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  flex-shrink: 0;
  svg {
    width: 100%;
    height: 100%;
  }
`;

const HeaderNumber = styled.span`
  font-weight: bold;
  font-size: 16px;
  line-height: 1.2;
`;

const HeaderText = styled.span`
  font-size: 1rem;
  line-height: 1.25;
  overflow-wrap: anywhere;
  min-width: 0;
`;

const SuccessMessageDiv = styled.div`
  text-align: center;
  font-size: clamp(1rem, 6vw, 2rem);
  line-height: 1.35;
  padding: 30px 10px;
  overflow-wrap: anywhere;
`;
