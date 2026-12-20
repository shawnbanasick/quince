// ** opt 2026-12-20 */

import React, { useEffect } from "react";
import styled from "styled-components";
import ReactHtmlParser from "html-react-parser";

import useSettingsStore from "../../globalState/useSettingsStore";
import useStore from "../../globalState/useStore";

import PresortModal from "./PresortModal";
import PresortDND from "./PresortDND";
import PresortPreventNavModal from "./PresortPreventNavModal";
import PresortFinishedModal from "./PresortFinishedModal";
import PresortIsComplete from "./PresortIsComplete";
import PleaseLogInFirst from "./PleaseLogInFirst";
import PresortDndImages from "./PresortDndImages";

import PromptUnload from "../../utilities/PromptUnload";
import decodeHTML from "../../utilities/decodeHTML";
import calculateTimeOnPage from "../../utilities/calculateTimeOnPage";

function getSessionId() {
  try {
    return localStorage.getItem("sessionId");
  } catch {
    return null;
  }
}

const PresortPage = () => {
  const config = useSettingsStore((state) => state.configObj);
  const isLoggedIn = useSettingsStore((state) => state.isLoggedIn);
  const presortNoReturn = useStore((state) => state.presortNoReturn);
  const setDisplayNextButton = useStore((state) => state.setDisplayNextButton);
  const requiresLogin =
    config.initialScreen !== "anonymous" && isLoggedIn === false;
  const active = !requiresLogin && !presortNoReturn;

  useEffect(() => {
    setDisplayNextButton(active);
  }, [active, setDisplayNextButton]);

  if (requiresLogin) return <PleaseLogInFirst />;
  if (presortNoReturn) return <PresortIsComplete />;
  return <ActivePresortPage key={getSessionId() ?? "legacy"} />;
};

function ActivePresortPage() {
  const lang = useSettingsStore((state) => state.langObj);
  const config = useSettingsStore((state) => state.configObj);
  const statementsObj = useSettingsStore((state) => state.statementsObj);
  const resetColumnStatements = useSettingsStore(
    (state) => state.resetColumnStatements,
  );
  const currentColumnStatements = useSettingsStore(
    (state) => state.columnStatements,
  );
  const configuredFont = useStore((state) => state.cardFontSizePresort);
  const setCurrentPage = useStore((state) => state.setCurrentPage);
  const setProgressScore = useStore((state) => state.setProgressScore);

  useEffect(() => {
    setCurrentPage("presort");
    try {
      localStorage.setItem("currentPage", "presort");
    } catch (error) {
      console.error("Unable to save current page.", error);
    }
    setProgressScore(15);
    let start = Date.now();
    const sessionId = getSessionId();
    const flush = () => {
      if (start === null) return;
      const startedAt = start;
      start = null;
      try {
        if (localStorage.getItem("sessionId") === sessionId) {
          calculateTimeOnPage(startedAt, "presortPage", "presortPage");
        }
      } catch (error) {
        console.error("Unable to save presort duration.", error);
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
  }, [setCurrentPage, setProgressScore]);

  // Preserve adjustable text sizing; reject invalid persisted numeric values.
  let cardFontSize = configuredFont;
  try {
    const saved = Number(localStorage.getItem("fontSizePresort"));
    if (Number.isFinite(saved) && saved > 0) cardFontSize = saved;
  } catch (error) {
    console.error("Unable to read presort font size.", error);
  }
  const imageSort = config.useImages;
  const source =
    config.setupTarget === "local"
      ? resetColumnStatements
      : statementsObj?.columnStatements;
  const columnStatements = imageSort
    ? Array.isArray(source?.imagesList)
      ? source
      : currentColumnStatements
    : Array.isArray(source?.statementList)
      ? source
      : currentColumnStatements;
  const titleBarText = ReactHtmlParser(decodeHTML(lang.titleBarText)) || "";

  return (
    <>
      <PromptUnload />
      <PresortModal />
      <PresortFinishedModal />
      <PresortPreventNavModal />
      <SortTitleBar $background={config.headerBarColor}>
        {titleBarText}
      </SortTitleBar>
      {imageSort ? (
        <PresortDndImages
          columnStatements={columnStatements}
          cardFontSize={cardFontSize}
        />
      ) : (
        <PresortDND
          columnStatements={columnStatements}
          cardFontSize={cardFontSize}
        />
      )}
    </>
  );
}

export default PresortPage;

const SortTitleBar = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  width: 100%;
  box-sizing: border-box;
  padding-left: 1.5vw;
  padding-right: 1.5vw;
  min-height: 50px;
  background-color: ${(props) => props.$background};
  color: white;
  font-weight: bold;
  font-size: 28px;
  position: fixed;
  z-index: 999;
  top: 0;
`;
