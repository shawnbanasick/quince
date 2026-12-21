// ** opt. 2024-12-21 **

import { useEffect, useRef, useState, useLayoutEffect } from "react";
import styled from "styled-components";
import ReactHtmlParser from "html-react-parser";

import useSettingsStore from "../../globalState/useSettingsStore";
import useStore from "../../globalState/useStore";

import { readRequired, readSetting, recoverThinCommit, commitThin } from "./mobileThinPersistence";
import finishThinningSorts from "./finishThinningSorts";
import mobileCardColor from "../presort/mobileCardColor";
import DownArrows from "../../assets/downArrows.svg?react";
import UpArrows from "../../assets/upArrows.svg?react";
import SelectionNumberDisplay from "./SelectedNumberDisplay";
import MobileThinMoveTopModal from "./MobileThinMoveTopModal";
import mobileMoveSelectedCards from "./mobileMoveSelectedCards";
import { moveCardById, moveSelectedToTop } from "./mobileThinCardOrder";
import HelpSymbol from "../../assets/helpSymbol.svg?react";
import useScreenOrientation from "../../utilities/useScreenOrientation";
import calculateTimeOnPage from "../../utilities/calculateTimeOnPage";

import decodeHTML from "../../utilities/decodeHTML";
import MobileModal from "../../utilities/MobileModal";

const parse = (value) => ReactHtmlParser(decodeHTML(String(value ?? "")));
const isArray = Array.isArray;
const isCols = (value) => Array.isArray(value?.statementList) && value.vCols && typeof value.vCols === "object";
const idOf = (c) => String(c.id);
const validCards = (cards) =>
  isArray(cards) &&
  cards.every((c) => c && c.id != null && String(c.id).trim()) &&
  new Set(cards.map(idOf)).size === cards.length;
const validStages = (stages) =>
  isArray(stages) &&
  stages.every(
    (s) =>
      ["left", "right"].includes(s?.side) &&
      s.targetCol != null &&
      Number.isInteger(Number(s.maxNum)) &&
      Number(s.maxNum) >= 0 &&
      Number.isInteger(Number(s.iteration)) &&
      Number(s.iteration) >= 1,
  );
const atBottom = (el) => !el || el.scrollHeight - el.clientHeight - el.scrollTop <= 15;

function validateActiveStage(progress) {
  const stage = progress.thinDisplayControllerArray[0];
  if (stage) {
    const cards = stage.side === "right" ? progress.selectedPosItems : progress.selectedNegItems;
    if (Number(stage.maxNum) > cards.length) throw new Error("Not enough statements for the active thinning stage.");
  }
  return progress;
}

function readProgress() {
  return validateActiveStage({
    selectedPosItems: readRequired("selectedPosItems", validCards),
    selectedNegItems: readRequired("selectedNegItems", validCards),
    thinDisplayControllerArray: readRequired("thinDisplayControllerArray", validStages),
  });
}

function finalValues(cols, distribution) {
  const result = finishThinningSorts(cols, distribution);
  // Both downstream representations must agree, including cleared selections.
  const vCols = Object.fromEntries(
    Object.entries(result.vCols).map(([name, items]) => [name, items.map((card) => ({ ...card, selected: false }))]),
  );
  const completed = { ...result, vCols };
  const finalCards = [...distribution].reverse().flatMap(([name]) => vCols[name]);
  return {
    m_FinalThinCols: finalCards,
    columnStatements: completed,
    m_ThinDisplayStatements: { display: false },
    // Written after completed results, for the existing navigation guard.
    m_ThinningFinished: true,
  };
}

// The long press uses pointer events and cancels on a scroll/drag. A successful
// long press consumes the subsequent click; keyboard clicks still move up.
function UpControl({ item, disabled, onUp, onHold, label, holdLabel }) {
  const timer = useRef(null);
  const start = useRef(null);
  const held = useRef(false);
  const cancel = () => {
    clearTimeout(timer.current);
    timer.current = null;
    start.current = null;
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <UpArrowContainer
      type="button"
      data-id={item.id}
      data-direction="up"
      data-statement={item.statement}
      data-color={item.color}
      aria-label={label}
      title={holdLabel}
      aria-disabled={disabled}
      onKeyDown={(e) => {
        held.current = false;
        if (e.key === "Enter" && e.shiftKey) {
          e.preventDefault();
          onHold();
        }
      }}
      onPointerDown={(e) => {
        cancel();
        held.current = false;
        if (!e.isPrimary || e.button !== 0) return;
        start.current = { x: e.clientX, y: e.clientY };
        timer.current = setTimeout(() => {
          held.current = true;
          onHold();
        }, 1000);
      }}
      onPointerMove={(e) => {
        if (start.current && Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > 10) cancel();
      }}
      onPointerUp={cancel}
      onPointerCancel={cancel}
      onPointerLeave={cancel}
      onContextMenu={(e) => e.preventDefault()}
      onClick={(e) => {
        if (held.current) {
          held.current = false;
          return;
        }
        if (!disabled) onUp(item.id);
      }}
    >
      <UpArrows aria-hidden="true" style={{ pointerEvents: "none", opacity: disabled ? ".35" : ".75" }} />
    </UpArrowContainer>
  );
}

export default function MobileThinning() {
  const langObj = useSettingsStore((s) => s.langObj) ?? {};
  const configObj = useSettingsStore((s) => s.configObj) ?? {};
  const mapObj = useSettingsStore((s) => s.mapObj);
  const showConfirmButton = useStore((s) => s.showConfirmButton);
  const setCurrentPage = useStore((s) => s.setCurrentPage);
  const setProgressScore = useStore((s) => s.setProgressScore);
  const setMoveTop = useStore((s) => s.setTriggerMobileThinMoveTopModal);
  const mobileThinFontSize = useStore((s) => s.mobileThinFontSize);
  const mobileThinViewSize = useStore((s) => s.mobileThinViewSize);
  const triggerHelp = useStore((s) => s.triggerMobileThinHelpModal);
  const setHelp = useStore((s) => s.setTriggerMobileThinHelpModal);
  const triggerPrevent = useStore((s) => s.triggerMobileThinPreventNavModal);
  const setPrevent = useStore((s) => s.setTriggerMobileThinPreventNavModal);
  const triggerScroll = useStore((s) => s.triggerMobileThinScrollBottomModal);
  const setScroll = useStore((s) => s.setTriggerMobileThinScrollBottomModal);
  const triggerGuidance = useStore((s) => s.triggerMobileThinGuidanceModal);
  const setGuidance = useStore((s) => s.setTriggerMobileThinGuidanceModal);
  const screenOrientation = useScreenOrientation();
  const divRef = useRef(null);
  const latest = useRef(null);
  const lock = useRef(false);
  const scrolled = useRef(false);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState(null);
  const [retry, setRetry] = useState(0);
  const stage = progress?.thinDisplayControllerArray[0];
  const sideKey = stage?.side === "right" ? "selectedPosItems" : "selectedNegItems";
  const cards = stage ? progress[sideKey] : [];
  const selectedCount = cards.filter((c) => c.selected === true).length;
  const required = Number(stage?.maxNum);
  const finished = progress !== null && !stage;
  const t = (key, fallback = "") => parse(langObj[key] ?? fallback);
  const plain = (key, fallback) => String(langObj[key] || fallback).replace(/<[^>]*>/g, "");

  function report(error) {
    console.error("Mobile thinning:", error);
    setError(error instanceof Error ? error.message : String(error));
  }

  useEffect(() => {
    const start = Date.now();
    setCurrentPage("thin");
    setProgressScore(20);
    try {
      localStorage.setItem("currentPage", "thin");
    } catch (e) {
      report(e);
    }
    return () => calculateTimeOnPage(start, "thinningPage", "thinningPage");
  }, [setCurrentPage, setProgressScore]);

  useEffect(() => {
    // Recovery/finalization happens after commit, never during rendering.
    try {
      recoverThinCommit();
      const next = readProgress();
      if (!next.thinDisplayControllerArray.length) {
        if (localStorage.getItem("m_ThinningFinished") !== "true") {
          const cols = readRequired("newCols", isCols);
          const distribution = readRequired("finalSortColData", isArray);
          commitThin(finalValues(cols, distribution));
        } else {
          readRequired("m_FinalThinCols", validCards);
          readRequired("columnStatements", isCols);
        }
      } else if (localStorage.getItem("m_ThinningFinished") === "true") {
        throw new Error("Finished flag conflicts with active thinning stages.");
      }
      latest.current = next;
      setProgress(next);
      setError(null);
      lock.current = false;
    } catch (e) {
      report(e);
    }
  }, [retry]);

  useLayoutEffect(() => {
    scrolled.current = false;
    if (divRef.current) {
      divRef.current.scrollTop = 0;
      scrolled.current = atBottom(divRef.current);
    }
  }, [stage, screenOrientation]);

  function updateCards(transform) {
    if (!stage || error || lock.current || latest.current?.thinDisplayControllerArray[0] !== stage) return;
    try {
      const prev = latest.current;
      const nextCards = transform(prev[sideKey]);
      if (nextCards === prev[sideKey]) return;
      commitThin({ [sideKey]: nextCards });
      const next = { ...prev, [sideKey]: nextCards };
      latest.current = next;
      setProgress(next);
    } catch (e) {
      report(e);
    }
  }

  function toggleCard(id) {
    updateCards((items) =>
      items.map((item) => {
        if (idOf(item) !== String(id)) return item;
        const selected = !item.selected;
        return {
          ...item,
          selected,
          targetcol: stage.targetCol,
          color: selected ? "lightyellow" : mobileCardColor(+item.psValue, mapObj),
        };
      }),
    );
  }

  function moveCard(id, delta) {
    updateCards((items) => moveCardById(items, id, delta));
  }

  function moveAllTop() {
    updateCards(moveSelectedToTop);
    setMoveTop(false);
  }

  function handleConfirm() {
    if (!stage || error || lock.current) return;
    const prev = latest.current;
    if (prev?.thinDisplayControllerArray[0] !== stage) return;
    const selected = prev[sideKey].filter((c) => c.selected === true);
    if (selected.length !== required) return;
    if (!scrolled.current && !atBottom(divRef.current)) {
      setScroll(true);
      return;
    }
    lock.current = true;
    try {
      const cols = readRequired("newCols", isCols);
      const distribution = readRequired("finalSortColData", isArray);
      const moved = mobileMoveSelectedCards(selected, cols, distribution, stage.targetCol);
      const nextCards = prev[sideKey].filter((c) => c.selected !== true);
      const nextStages = prev.thinDisplayControllerArray.slice(1);
      const next = validateActiveStage({ ...prev, [sideKey]: nextCards, thinDisplayControllerArray: nextStages });
      const values = { newCols: moved, [sideKey]: nextCards, thinDisplayControllerArray: nextStages };
      if (!nextStages.length) Object.assign(values, finalValues(moved, distribution));
      commitThin(values);
      latest.current = next;
      scrolled.current = false;
      setProgress(next);
      if (nextStages[0] && Number(nextStages[0].iteration) <= Number(configObj.thinGuidanceModalMaxIterations))
        setGuidance(true);
      if (!nextStages.length) setGuidance(false);
    } catch (e) {
      report(e);
    } finally {
      lock.current = false;
    }
  }

  const orientation = String(screenOrientation);
  if (orientation.startsWith("landscape"))
    return (
      <OrientationDiv>
        <h1>{t("screenOrientationText")}</h1>
      </OrientationDiv>
    );
  if (error)
    return (
      <MainContainer>
        <FinishedMessage role="alert">
          <div>
            {t(
              "mobileThinSaveError",
              "Unable to continue thinning. Your saved responses have not been discarded. Please retry or contact the researcher.",
            )}
            <p>
              <button type="button" onClick={() => setRetry((n) => n + 1)}>
                {t("mobileThinRetryText", "Retry")}
              </button>
            </p>
          </div>
        </FinishedMessage>
      </MainContainer>
    );
  if (!progress) return <MainContainer aria-busy="true" />;

  const guidancePrefix = stage?.side === "right" ? "mobileGuidanceModalRight" : "mobileGuidanceModalLeft";
  const iteration = Number(stage?.iteration) === 1 ? 1 : 2;
  const canConfirm = !!stage && selectedCount === required;
  const viewSize = readSetting("m_ViewSizeObject", Number(mobileThinViewSize) || 68);
  const fontSize = readSetting("m_FontSizeObject", Number(mobileThinFontSize) || 2);
  return (
    <MainContainer>
      <MobileThinMoveTopModal onClick={moveAllTop} />
      <MobileModal
        id="mobileThinGuidance"
        head={t(guidancePrefix + iteration + "Header")}
        text={t(guidancePrefix + iteration + "Text")}
        trigger={!!stage && triggerGuidance}
        setTrigger={setGuidance}
        showArrow={false}
        height="250px"
      />
      <MobileModal
        id="mobileThinHelp"
        head={t("mobileThinHelpModalHead")}
        text={t("mobileThinHelpModalText")}
        trigger={triggerHelp}
        setTrigger={setHelp}
        showArrow
        height="450px"
      />
      <MobileModal
        id="mobileThinScroll"
        head={t("mobileThinScrollBottomModalHead")}
        text={t("mobileThinScrollBottomModalText")}
        trigger={triggerScroll}
        setTrigger={setScroll}
        showArrow={false}
        height="150px"
      />
      <MobileModal
        id="mobileThinPrevent"
        head={parse(langObj.mobileThinPreventNavModalHead ?? langObj.thinningPreventNavModalHead)}
        text={parse(langObj.mobileThinPreventNavModalText ?? langObj.thinningPreventNavModalText)}
        trigger={triggerPrevent}
        setTrigger={setPrevent}
        showArrow={false}
        height="150px"
      />
      <SortTitleBar $background={configObj.headerBarColor}>
        {t("mobileThinConditionsOfInstruction")}
        <HelpContainer
          type="button"
          aria-label={plain("mobileThinHelpModalHead", "Help")}
          onClick={() => setHelp(true)}
        >
          <HelpSymbol aria-hidden="true" />
        </HelpContainer>
      </SortTitleBar>
      {finished ? (
        <FinishedMessage>
          <div>{t("mobileThinProcessCompleteMessage")}</div>
        </FinishedMessage>
      ) : (
        <>
          <HeadersContainer>
            <SelectionNumberDisplay selected={selectedCount} required={required} />
            {showConfirmButton && (
              <ConfirmButton
                type="button"
                onClick={handleConfirm}
                disabled={!canConfirm}
                $fontColor={canConfirm ? "white" : "#364152"}
                $color={canConfirm ? "#337ab7" : "#d3d3d3"}
              >
                {t("mobileThinSubmitButtonText")}
              </ConfirmButton>
            )}
          </HeadersContainer>
          <StatementsContainer
            ref={divRef}
            onScroll={(e) => {
              if (atBottom(e.currentTarget)) scrolled.current = true;
            }}
            $viewSize={viewSize}
          >
            {cards.map((item, index) => (
              <ItemContainer key={item.id}>
                <DownArrowContainer
                  type="button"
                  aria-label={plain("mobileThinMoveDownLabel", "Move down")}
                  data-id={item.id}
                  data-direction="down"
                  data-statement={item.statement}
                  data-color={item.color}
                  disabled={index === cards.length - 1}
                  onClick={() => moveCard(item.id, 1)}
                >
                  <DownArrows aria-hidden="true" style={{ pointerEvents: "none", opacity: ".75" }} />
                </DownArrowContainer>
                <InternalDiv
                  type="button"
                  id={item.id}
                  aria-pressed={item.selected === true}
                  data-id={item.id}
                  data-direction="allTop"
                  data-selected={item.selected === true}
                  data-targetcol={stage.targetCol}
                  data-max={required}
                  $color={item.selected === true ? "lightyellow" : item.color || mobileCardColor(+item.psValue, mapObj)}
                  $fontSize={fontSize}
                  onClick={() => toggleCard(item.id)}
                >
                  {item.statement}
                  {item.selected === true && <SelectionCheck aria-hidden="true">✓</SelectionCheck>}
                </InternalDiv>
                <UpControl
                  item={item}
                  disabled={index === 0}
                  onUp={(id) => moveCard(id, -1)}
                  onHold={() => setMoveTop(true)}
                  label={plain("mobileThinMoveUpLabel", "Move up")}
                  holdLabel={plain("moveTopMobileHead", "Hold to move selected cards to top")}
                />
              </ItemContainer>
            ))}
          </StatementsContainer>
          <BoxSizeMessage>{t("expandViewMessage")}</BoxSizeMessage>
        </>
      )}
    </MainContainer>
  );
}

const StatementsContainer = styled.div`
  display: flex;
  align-self: center;
  justify-self: center;
  margin-top: 10px;
  flex-direction: row;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 15px;
  background-color: #e5e5e5;
  width: 96vw;
  height: ${(props) => `${props.$viewSize}vh`};
  border-radius: 3px;
  text-align: center;
  color: ${(props) => {
    return props.theme.mobileText;
  }};
  overflow-x: hidden;
  overflow-y: auto;
  padding-bottom: 10px;
  padding-top: 10px;
  border-radius: 5px;
  border: 1px solid darkgray;
  user-select: none;
`;

const SortTitleBar = styled.div`
  display: flex;
  width: 100%;
  box-sizing: border-box;
  padding-left: 10px;
  padding-right: 1.5vw;
  padding-top: 5px;
  min-height: 30px;
  margin-bottom: 10px;
  background-color: ${(props) => props.$background};
  justify-content: space-between;
  align-items: center;
  color: white;
  font-weight: bold;
  font-size: 4.5vw;
  user-select: none;
`;

const MainContainer = styled.div`
  display: flex;
  flex-direction: column;
  align-content: flex-start;
  /* gap: 5px; */
  align-items: center;
  width: 100%;
  box-sizing: border-box;
  height: 100vh;
  height: 100dvh;
`;

const ConfirmButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: ${(props) => {
    return props.$color;
  }};
  color: ${(props) => {
    return props.$fontColor;
  }};
  font-size: 1.2em;
  font-weight: normal;
  padding: 0.25em 0.5em;
  height: 34px;
  min-width: 115px;
  text-decoration: none;
  border: 0px;
  border: 1px solid gray;
  border-radius: 3px;
  user-select: none;
`;

const InternalDiv = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: ${(props) => props.$color};
  flex: 1;
  min-width: 0;
  position: relative;
  padding-right: 24px;
  overflow-wrap: anywhere;
  cursor: pointer;
  color: inherit;
  min-height: 8vh;
  font-size: ${(props) => {
    return `${props.$fontSize}vh`;
  }};
  text-align: center;
  border: 1px solid black;
  border-radius: 8px;
  padding: 5px 24px 5px 5px;
`;

const UpArrowContainer = styled.button`
  display: flex;
  width: 10vw;
  flex-shrink: 0;
  touch-action: pan-y;
  background-color: #e5e5e5;
  border-top-right-radius: 3px;
  border-bottom-right-radius: 3px;
  display: flex;
  justify-content: center;
  align-items: center;
  font-size: 2vh;
  border: 0px;
  cursor: pointer;
  &:disabled {
    opacity: 0.35;
    cursor: default;
  }
`;

const DownArrowContainer = styled.button`
  width: 10vw;
  flex-shrink: 0;
  touch-action: pan-y;
  background-color: #e5e5e5;
  border-top-left-radius: 3px;
  border-bottom-left-radius: 3px;
  display: flex;
  justify-content: center;
  align-items: center;
  font-size: 2vh;
  border: 0px;
  cursor: pointer;
  &:disabled {
    opacity: 0.35;
    cursor: default;
  }
`;

const ItemContainer = styled.div`
  display: flex;
  align-items: stretch;
  min-height: 10vh;
  flex-direction: row;
  width: 96%;
`;

const HeadersContainer = styled.div`
  display: flex;
  flex-direction: row;
  justify-content: center;
  align-items: center;
  max-width: 96vw;
  flex-wrap: wrap;
  height: 50px;
  gap: clamp(12px, 8vw, 55px);
  user-select: none;
`;

const HelpContainer = styled.button`
  display: flex;
  justify-content: center;
  margin-right: 5px;
  align-items: center;
  padding-bottom: 5px;
  width: 44px;
  height: 44px;
  flex-shrink: 0;
  background: transparent;
  border: 0;
  cursor: pointer;
  color: black;
  font-size: 2.5vh;
  font-weight: bold;
  user-select: none;
`;

const FinishedMessage = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  text-align: center;
  font-size: 3.5vh;
  font-weight: bold;
  min-height: 30vh;
  margin-top: 30px;
  width: 80vw;
  color: ${(props) => {
    return props.theme.mobileText;
  }};
  font-size: 22px;
`;

const OrientationDiv = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  width: 100%;
  box-sizing: border-box;
  height: 100vh;
  height: 100dvh;
  color: ${(props) => {
    return props.theme.mobileText;
  }};
`;

const BoxSizeMessage = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  text-align: center;
  font-size: 1.5vh;
  font-weight: bold;
  margin-top: 10px;
  width: 80vw;
  user-select: none;
`;

const SelectionCheck = styled.span`
  position: absolute;
  top: 3px;
  right: 6px;
  color: #725600;
  font-weight: bold;
  font-size: 16px;
`;
