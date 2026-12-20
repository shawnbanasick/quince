// ** opt 2024-06-19 */

import { useEffect, useRef, useCallback, useState } from "react";
import styled from "styled-components";
import calculateTimeOnPage from "../../utilities/calculateTimeOnPage";
import PleaseLogInFirst from "./PleaseLogInFirst";
import ReactHtmlParser from "html-react-parser";
import decodeHTML from "../../utilities/decodeHTML";
import useSettingsStore from "../../globalState/useSettingsStore";
import useStore from "../../globalState/useStore";
import MobileStatementBox from "./MobileStatementBox";
import MobilePreviousAssignmentBox from "./MobilePreviousAssignmentBox";
import useScreenOrientation from "../../utilities/useScreenOrientation";
import calcThinDisplayControllerArray from "./calcThinDisplayControllerArray";
import MobileModal from "../../utilities/MobileModal";
import MobilePresortRedoModal from "./MobilePresortRedoModal";
import MobilePresortFinishedModal from "./MobilePresortFinishedModal";
import MobilePresortButtons from "./MobilePresortButtons";
import mobileCardColor from "./mobileCardColor";
import {
  loadPresort,
  nextAssignment,
  redoAssignment,
  persistPresort,
  readJSON,
} from "./mobilePresortState";
import HelpSymbol from "../../assets/helpSymbol.svg?react";

const parse = (value) => ReactHtmlParser(decodeHTML(value ?? "") || "");
const plain = (value) =>
  String(decodeHTML(value ?? "") ?? "").replace(/<[^>]*>/g, "");
const isHidden = () => {
  try {
    const display = readJSON(localStorage, "m_PresortDisplayStatements", {
      display: true,
    });
    return display?.display === false || display?.display === "false";
  } catch (error) {
    console.error(error);
    return true;
  }
};
const modalIsOpen = () => {
  const live = useStore.getState();
  return (
    live.triggerMobilePresortHelpModal ||
    live.triggerMobilePresortRedoModal ||
    live.triggerMobilePresortFinishedModal ||
    live.triggerMobilePresortPreventNavModal
  );
};
const safeLoad = (mapObj) => {
  try {
    return { state: loadPresort(localStorage, mapObj), error: "" };
  } catch (error) {
    console.error(error);
    return { state: null, error: error.message };
  }
};

const MobilePresortContent = () => {
  const lang = useSettingsStore((state) => state.langObj) ?? {};
  const config = useSettingsStore((state) => state.configObj) ?? {};
  const mapObj = useSettingsStore((state) => state.mapObj);
  const setCurrentPage = useStore((state) => state.setCurrentPage);
  const setProgressScore = useStore((state) => state.setProgressScore);
  const setPresortFinished = useStore((state) => state.setPresortFinished);
  const fontSize = useStore((state) => state.mobilePresortFontSize);
  const helpOpen = useStore((state) => state.triggerMobilePresortHelpModal);
  const setHelpOpen = useStore(
    (state) => state.setTriggerMobilePresortHelpModal,
  );
  const redoOpen = useStore((state) => state.triggerMobilePresortRedoModal);
  const setRedoOpen = useStore(
    (state) => state.setTriggerMobilePresortRedoModal,
  );
  const finishedOpen = useStore(
    (state) => state.triggerMobilePresortFinishedModal,
  );
  const setFinishedOpen = useStore(
    (state) => state.setTriggerMobilePresortFinishedModal,
  );
  const preventOpen = useStore(
    (state) => state.triggerMobilePresortPreventNavModal,
  );
  const setPreventOpen = useStore(
    (state) => state.setTriggerMobilePresortPreventNavModal,
  );

  const [initial] = useState(() => safeLoad(mapObj));
  const [state, setState] = useState(initial.state);
  const stateRef = useRef(initial.state);
  const [error, setError] = useState(initial.error);
  const [redoCard, setRedoCard] = useState(null);
  const busy = useRef(false);
  const orientation = useScreenOrientation();
  const landscape =
    typeof orientation === "string" && orientation.startsWith("landscape");
  const hidden = Boolean(state?.hidden || isHidden());
  const blocked = Boolean(
    helpOpen || redoOpen || finishedOpen || preventOpen || landscape,
  );

  useEffect(() => {
    const start = Date.now();
    setCurrentPage("presort");
    try {
      localStorage.setItem("currentPage", "presort");
    } catch (err) {
      console.error(err);
    }
    setProgressScore(20);
    // A previous unmounted redo modal cannot be reconstructed without its card.
    setRedoOpen(false);
    return () => calculateTimeOnPage(start, "presortPage", "presortPage");
  }, [setCurrentPage, setProgressScore, setRedoOpen]);

  useEffect(() => {
    setPresortFinished(Boolean(stateRef.current?.finalized));
  }, [setPresortFinished]);

  const commit = useCallback(
    (next) => {
      if (!next || isHidden()) return false;
      try {
        const old = stateRef.current;
        const committed = persistPresort(
          localStorage,
          next,
          calcThinDisplayControllerArray,
        );
        stateRef.current = committed;
        setState(committed);
        setError("");
        setPresortFinished(committed.finalized);
        if (committed.finalized && !old?.finalized) setFinishedOpen(true);
        return true;
      } catch (err) {
        console.error(err);
        setError(
          err.message || "Unable to save the presort. Please try again.",
        );
        return false;
      }
    },
    [setPresortFinished, setFinishedOpen],
  );

  const processClick = useCallback(
    (value, expectedId) => {
      if (
        blocked ||
        modalIsOpen() ||
        isHidden() ||
        busy.current ||
        !stateRef.current ||
        stateRef.current.hidden
      )
        return;
      const current = stateRef.current;
      // Ignore events originating from an already replaced card.
      if (current.remaining[0]?.id !== expectedId || !expectedId) return;
      busy.current = true;
      try {
        if (
          commit(nextAssignment(current, value, mapObj)) &&
          typeof navigator.vibrate === "function"
        ) {
          try {
            navigator.vibrate(100);
          } catch {
            /* optional feedback */
          }
        }
      } finally {
        busy.current = false;
      }
    },
    [blocked, commit, mapObj],
  );

  const closeRedo = () => {
    setRedoOpen(false);
    setRedoCard(null);
  };

  const handleRedo = (item) => {
    if (blocked || modalIsOpen() || isHidden() || stateRef.current?.hidden)
      return;
    setRedoCard(item);
    setRedoOpen(true);
  };
  const handleRedoClick = (value) => {
    if (!redoCard || busy.current || !stateRef.current) return;
    busy.current = true;
    try {
      if (commit(redoAssignment(stateRef.current, redoCard.id, value, mapObj)))
        closeRedo();
    } finally {
      busy.current = false;
    }
  };

  const currentId = state?.remaining[0]?.id;
  useEffect(() => {
    if (blocked || !currentId || hidden) return;
    const handleKeyUp = (event) => {
      if (
        event.ctrlKey ||
        event.altKey ||
        event.metaKey ||
        event.shiftKey ||
        event.repeat ||
        event.target?.closest?.(
          "input, textarea, select, [contenteditable], [role=dialog]",
        )
      )
        return;
      const values = { 1: -2, 2: 0, 3: 2 };
      if (Object.hasOwn(values, event.key)) {
        event.preventDefault();
        processClick(values[event.key], currentId);
      }
    };
    window.addEventListener("keyup", handleKeyUp);
    return () => window.removeEventListener("keyup", handleKeyUp);
  }, [blocked, currentId, hidden, processClick]);

  // Recover older sessions that saved every assignment but failed finalization.
  // Never rewrite newCols if the participant has advanced to later stages.
  useEffect(() => {
    const current = stateRef.current;
    if (
      current &&
      !current.hidden &&
      !current.finalized &&
      current.remaining.length === 0
    ) {
      commit(current);
    }
  }, [commit]);

  if (landscape)
    return (
      <OrientationDiv>
        <h1>{parse(lang.screenOrientationText)}</h1>
      </OrientationDiv>
    );

  const left = parse(lang.mobilePresortAssignLeft);
  const right = parse(lang.mobilePresortAssignRight);
  const labels = [
    plain(lang.mobilePresortAssignLeft),
    "Neutral",
    plain(lang.mobilePresortAssignRight),
  ];
  return (
    <Container>
      <MobileModal
        head={parse(lang.mobilePresortHelpModalHead)}
        text={parse(lang.mobilePresortHelpModalText)}
        trigger={helpOpen}
        setTrigger={setHelpOpen}
        showArrow
        height="450px"
      />
      <MobilePresortRedoModal
        statement={redoCard}
        clickFunction={handleRedoClick}
        onClose={closeRedo}
        error={error}
      />
      <MobileModal
        head={parse(lang.mobilePresortPreventNavModalHead)}
        text={parse(lang.mobilePresortPreventNavModalText)}
        trigger={preventOpen}
        setTrigger={setPreventOpen}
        showArrow={false}
        height="150px"
      />
      <MobilePresortFinishedModal />
      <SortTitleBar $background={config.headerBarColor}>
        {parse(lang.mobilePresortConditionsOfInstruction)}
        <HelpButton
          type="button"
          aria-label={plain(lang.mobilePresortHelpModalHead) || "Help"}
          onClick={() => setHelpOpen(true)}
        >
          <HelpSymbol aria-hidden="true" />
        </HelpButton>
      </SortTitleBar>
      {error && (
        <ErrorMessage role="alert">
          {error}
          {!state && (
            <button type="button" onClick={() => window.location.reload()}>
              Reload
            </button>
          )}
          {state &&
            !state.hidden &&
            !state.finalized &&
            !state.remaining.length && (
              <button type="button" onClick={() => commit(stateRef.current)}>
                Retry
              </button>
            )}
        </ErrorMessage>
      )}
      {state &&
        (hidden ? (
          state.finalized ? (
            <FinishedMessage>
              {parse(lang.mobilePresortProcessCompleteMessage)}
            </FinishedMessage>
          ) : (
            <ErrorMessage role="alert">
              The saved presort is incomplete.
            </ErrorMessage>
          )
        ) : (
          <>
            <MobileStatementBox
              fontSize={+fontSize}
              statement={
                state.remaining.length
                  ? state.remaining[0].statement
                  : state.finalized
                    ? parse(lang.mobilePresortEvaluationsComplete)
                    : null
              }
              backgroundColor={mobileCardColor("unassigned", mapObj)}
            />
            <ButtonRowLabel>
              <AssignDiv>{left}</AssignDiv>
              <CountDiv>
                {state.results.length} / {state.total}
              </CountDiv>
              <AssignDiv>{right}</AssignDiv>
            </ButtonRowLabel>
            <MobilePresortButtons
              mapObj={mapObj}
              labels={labels}
              disabled={blocked || !currentId}
              onAssign={(value) => processClick(value, currentId)}
            />
            <RowText>{parse(lang.mobilePresortCompletedLabel)}</RowText>
            <MobilePreviousAssignmentBox
              statements={state.results}
              onClick={handleRedo}
              redoLabel={plain(lang.mobilePresortRedoModalHead)}
            />
            <BoxSizeMessage>{parse(lang.expandViewMessage)}</BoxSizeMessage>
          </>
        ))}
    </Container>
  );
};

const MobilePresortPage = () => {
  const initialScreen = useSettingsStore(
    (state) => state.configObj?.initialScreen,
  );
  const isLoggedIn = useSettingsStore((state) => state.isLoggedIn);
  if (initialScreen !== "anonymous" && !isLoggedIn) return <PleaseLogInFirst />;
  return <MobilePresortContent />;
};

export default MobilePresortPage;

const Container = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  min-height: 100vh;
  min-height: 100dvh;
  width: 100%;
  box-sizing: border-box;
  padding-bottom: 10px;
  background-color: #f3f4f6;
`;
const SortTitleBar = styled.div`
  display: flex;
  width: 100%;
  box-sizing: border-box;
  padding: 5px 1.5vw 5px 10px;
  min-height: 44px;
  background-color: ${({ $background }) => $background};
  justify-content: space-between;
  align-items: center;
  text-align: center;
  color: white;
  font-weight: bold;
  font-size: 4.5vw;
  margin-bottom: 10px;
`;
const HelpButton = styled.button`
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  flex-shrink: 0;
  border: 0;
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
  min-height: 100vh;
  text-align: center;
`;
const ButtonRowLabel = styled.div`
  display: flex;
  justify-content: space-between;
  width: 85vw;
  min-height: 6vh;
  align-items: flex-end;
  margin-top: 5px;
`;
const AssignDiv = styled.div`
  width: 28vw;
  text-align: center;
  overflow-wrap: anywhere;
  font-size: 1.5vh;
`;
const CountDiv = styled.div`
  width: 28vw;
  text-align: center;
  font-size: 20px;
  font-weight: bold;
  color: ${({ theme }) => theme.mobileText};
`;
const RowText = styled.div`
  font-size: 2.5vh;
  color: ${({ theme }) => theme.mobileText};
`;
const BoxSizeMessage = styled.div`
  text-align: center;
  font-size: 1.5vh;
  font-weight: bold;
  margin-top: 10px;
  width: 80vw;
`;
const FinishedMessage = styled.div`
  display: grid;
  place-items: center;
  text-align: center;
  font-weight: bold;
  min-height: 30vh;
  width: 80vw;
  font-size: 22px;
  color: ${({ theme }) => theme.mobileText};
`;
const ErrorMessage = styled.div`
  width: 85vw;
  box-sizing: border-box;
  background: #fff1f2;
  border: 1px solid #b91c1c;
  color: #7f1d1d;
  border-radius: 4px;
  padding: 10px;
  margin-bottom: 8px;
  button {
    margin: 0 8px;
    min-height: 44px;
  }
`;
