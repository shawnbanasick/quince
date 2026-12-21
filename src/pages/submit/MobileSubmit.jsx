import { useEffect, useState } from "react";
import styled from "styled-components";
import useStore from "../../globalState/useStore";
import useSettingsStore from "../../globalState/useSettingsStore";
import calculateTimeOnPage from "../../utilities/calculateTimeOnPage";
import decodeHTML from "../../utilities/decodeHTML";
import ReactHtmlParser from "html-react-parser";
import MobileSubmitButtonBaserow from "./MobileSubmitButtonBaserow";
import getCurrentDateTime from "../../utilities/getCurrentDateTime";
import useScreenOrientation from "../../utilities/useScreenOrientation";
import PromptUnload from "../../utilities/PromptUnload";
import { v4 as uuid } from "uuid";
import prepareMobileSubmissionResults, { createRecoverySnapshot } from "./prepareMobileSubmissionResults";
import { isEnabled, linkedProjectHref, downloadText } from "./submissionUtilities";

const getSetCurrentPage = state => state.setCurrentPage;
const getSetProgressScore = state => state.setProgressScore;
const getLangObj = state => state.langObj;
const getConfigObj = state => state.configObj;
const getMapObj = state => state.mapObj;
const getStatementsObj = state => state.statementsObj;
const getDisplayGoodbyeMessage = state => state.displayGoodbyeMessage;
const getSetDisplayGoodbyeMessage = state => state.setDisplayGoodbyeMessage;

export default function MobileSubmit() {
  const setCurrentPage = useStore(getSetCurrentPage);
  const setProgressScore = useStore(getSetProgressScore);
  const lang = useSettingsStore(getLangObj);
  const config = useSettingsStore(getConfigObj);
  const mapObj = useSettingsStore(getMapObj);
  const statementsObj = useSettingsStore(getStatementsObj);
  const displayGoodbyeMessage = useStore(getDisplayGoodbyeMessage);
  const setDisplayGoodbyeMessage = useStore(getSetDisplayGoodbyeMessage);
  const [showTextAbove, setShowTextAbove] = useState(true);
  const [snapshot, setSnapshot] = useState(null);
  const [validationError, setValidationError] = useState("");
  const [recoveryError, setRecoveryError] = useState(false);
  const [prepareAttempt, setPrepareAttempt] = useState(0);
  const orientation = useScreenOrientation();
  const landscape = typeof orientation === "string" && orientation.startsWith("landscape");
  const renderText = value => ReactHtmlParser(decodeHTML(value ?? "")) || "";

  useEffect(() => {
    const started = Date.now();
    setCurrentPage("submit");
    setProgressScore(20);
    setDisplayGoodbyeMessage(false);
    try { localStorage.setItem("currentPage", "submit"); }
    catch { /* Preparation reports inaccessible storage. */ }
    return () => {
      try { calculateTimeOnPage(started, "submitPage", "submitPage"); }
      catch { /* Do not prevent navigation if timing storage is unavailable. */ }
    };
  }, [setCurrentPage, setProgressScore, setDisplayGoodbyeMessage]);

  useEffect(() => {
    if (!config || snapshot) return;
    setValidationError("");
    try {
      setSnapshot(prepareMobileSubmissionResults({
        storage: localStorage, config, statementsObj, mapObj, createId: uuid,
        dateString: getCurrentDateTime(),
      }));
    } catch (error) {
      setValidationError(error?.message || "The results could not be prepared.");
    }
  }, [config, statementsObj, mapObj, prepareAttempt, snapshot]);

  const handleRecovery = () => {
    try {
      const recovery = createRecoverySnapshot(localStorage);
      downloadText(JSON.stringify(recovery, null, 2), "KADE_mobile_recovery.json", "application/json");
      setRecoveryError(false);
    } catch { setRecoveryError(true); }
  };

  const linkedUrl = snapshot && isEnabled(config.linkToSecondProject)
    ? linkedProjectHref(config.secondProjectUrl, snapshot.ids, window.location.href) : null;

  // Do not unmount the submission controls during an orientation change.
  // The request, failure count, snapshot and fallback state remain intact.
  return (
    <>
      {!displayGoodbyeMessage && <PromptUnload />}
      {landscape && (
        <OrientationDiv><h1>{renderText(lang.screenOrientationText)}</h1></OrientationDiv>
      )}
      <div hidden={landscape} style={{ width: "100%" }}>
        {displayGoodbyeMessage && snapshot ? (
          <GoodbyeDivContainer>
            <GoodbyeDiv>
              {isEnabled(config.linkToSecondProject) ? (
                <>
                  {renderText(lang.linkedProjectMessage)}
                  {linkedUrl ? (
                    <StyledButton id="secondProjectLink" href={linkedUrl}>
                      {renderText(lang.linkedProjectBtnMessage)}
                    </StyledButton>
                  ) : <SubmissionWarning role="alert">{renderText(lang.invalidLinkedProjectUrl || "The linked project URL is invalid. Please contact the researcher.")}</SubmissionWarning>}
                </>
              ) : renderText(lang.goodbyeMessage)}
            </GoodbyeDiv>
          </GoodbyeDivContainer>
        ) : (
          <ScrollableContainer>
            <SortTitleBar background={config?.headerBarColor}>{renderText(lang.mobileSortTitleBar)}</SortTitleBar>
            <MainContainer>
              {validationError ? (
                <SubmissionWarning role="alert">
                  {renderText(lang.submissionValidationError || "The results could not be validated. Your results have not been sent. Please contact the researcher or check the results again.")}
                  <p>{validationError}</p>
                  <RecoveryButton type="button" onClick={() => setPrepareAttempt(n => n + 1)}>
                    {renderText(lang.checkResultsAgain || "Check results again")}
                  </RecoveryButton>
                  <RecoveryButton type="button" onClick={handleRecovery}>
                    {renderText(lang.downloadRecoveryResults || "Download recovery data")}
                  </RecoveryButton>
                  {recoveryError && <p>{renderText(lang.downloadRecoveryError || "Unable to download recovery data.")}</p>}
                </SubmissionWarning>
              ) : !snapshot ? (
                <ContentDiv role="status">{renderText(lang.preparingResults || "Preparing results…")}</ContentDiv>
              ) : (
                <>
                  {showTextAbove && <ContentDiv>{renderText(lang.transferTextAbove)}</ContentDiv>}
                  <MobileSubmitButtonBaserow
                    key={`${snapshot.ids.randomId}:${snapshot.ids.sessionId}:${config.baserowDatabaseIdNumber}`}
                    results={snapshot.results} ids={snapshot.ids} setShowText={setShowTextAbove}
                  />
                  {showTextAbove && <BelowContentDiv>{renderText(lang.transferTextBelow)}</BelowContentDiv>}
                </>
              )}
            </MainContainer>
          </ScrollableContainer>
        )}
      </div>
    </>
  );
}

const MainContainer = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-self: center;
  width: 96vw;
  margin-top: 10px;
  min-height: 80vh;
  user-select: none;
  background-color: #f3f4f6;
  color: ${(props) => {
    return props.theme.mobileText;
  }};
`;

const SortTitleBar = styled.div`
  display: flex;
  width: 100%;
  box-sizing: border-box;
  padding-left: 10px;
  padding-right: 1.5vw;
  padding-top: 5px;
  min-height: 30px;
  background-color: ${(props) => props.background};
  justify-content: space-between;
  align-items: center;
  color: white;
  font-weight: bold;
  font-size: 4.5vw;
  user-select: none;
`;

const ContentDiv = styled.div`
  display: flex;
  flex-direction: column;
  justify-content: center;
  text-align: center;
  align-items: center;
  width: 80%;
  font-size: 15px;
  padding: 25px;
  box-sizing: border-box;
  overflow-wrap: anywhere;
  align-self: center;
`;

const BelowContentDiv = styled.div`
  display: flex;
  flex-direction: column;
  justify-content: center;
  text-align: center;
  align-items: center;
  width: 80%;
  font-size: 14px;
  padding: 10px;
  align-self: center;
`;

const GoodbyeDivContainer = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
`;

const GoodbyeDiv = styled.div`
  display: flex;
  justify-self: center;
  width: 80vw;
  min-height: calc(100vh - 50px);
  overflow-wrap: anywhere;
  text-align: center;
  font-size: 22px;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  color: ${(props) => {
    return props.theme.mobileText;
  }};
`;

const OrientationDiv = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  width: 100vw;
  height: 100vh;
`;

const ScrollableContainer = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  box-sizing: border-box;
  max-height: 90vh; /* Set desired max height */
  overflow-y: auto;
  overflow-x: hidden;
  padding: 10px;

  /* Optional: Custom scrollbar styling */
  &::-webkit-scrollbar {
    width: 8px;
  }

  &::-webkit-scrollbar-track {
    background: #f1f1f1;
    border-radius: 4px;
  }

  &::-webkit-scrollbar-thumb {
    background: #888;
    border-radius: 4px;
  }

  &::-webkit-scrollbar-thumb:hover {
    background: #555;
  }
`;

const StyledButton = styled.a`
  grid-area: b;
  border-color: #2e6da4;
  color: white;
  font-size: 0.8em;
  font-weight: bold;
  padding: 0.25em 1em;
  border-radius: 3px;
  text-decoration: none;
  width: fit-content;
  height: 50px;
  justify-self: right;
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
  width: 85%;
  box-sizing: border-box;
  padding: 12px;
  background: #ffc067;
  color: #302519;
  border-radius: 10px;
  text-align: center;
  overflow-wrap: anywhere;
`;
const RecoveryButton = styled.button`
  display: block;
  margin: 12px auto;
  max-width: 100%;
  min-height: 44px;
  padding: 0.5em 1em;
  background: ${({ theme }) => theme.primary};
  color: white;
  border: 1px solid #2e6da4;
  border-radius: 3px;
`;
