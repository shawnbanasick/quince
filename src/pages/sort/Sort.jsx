import React, {
  useState,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";
import styled from "styled-components";
import ReactHtmlParser from "html-react-parser";
import SortGrid from "./SortGrid";
import SortGridImages from "./SortGridImages";
import SortHelpModal from "./SortHelpModal";
import PreventSortNavModal from "./PreventSortNavModal";
import OverloadedColumnModal from "./OverloadedColumnModal";
import SortColGuides from "./SortColGuides";
import SortingFinishedModal from "../../utilities/SortingFinishedModal";
import PromptUnload from "../../utilities/PromptUnload";
import calculateTimeOnPage from "../../utilities/calculateTimeOnPage";
import decodeHTML from "../../utilities/decodeHTML";
import useSettingsStore from "../../globalState/useSettingsStore";
import useStore from "../../globalState/useStore";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

// Returns a debounced function with a `.cancel()` method so callers can clear
// any in-flight timer on unmount.
function debounce(fn, ms) {
  let timer;
  const debounced = (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      fn(...args);
    }, ms);
  };
  debounced.cancel = () => clearTimeout(timer);
  return debounced;
}

// localStorage can throw (Safari private mode, blocked storage, quota), so
// every access goes through these wrappers.
function readStoredNumber(key) {
  try {
    const value = Number(localStorage.getItem(key));
    return Number.isFinite(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}

function writeStored(key, value) {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    /* storage unavailable - non-fatal */
  }
}

// Parses researcher-authored HTML into React nodes. Always hands the decoder
// a string so undefined/null content can't throw.
// NOTE: html-react-parser does not sanitize. If this content can ever come
// from a source less trusted than the researcher, run it through DOMPurify
// before parsing.
function parseHtml(value) {
  return ReactHtmlParser(decodeHTML(typeof value === "string" ? value : ""));
}

const getViewport = () => ({
  height: window.innerHeight,
  width: document.body.clientWidth,
});

/* -------------------------------------------------------------------------- */
/* Store selectors                                                            */
/* -------------------------------------------------------------------------- */

const getLangObj = (state) => state.langObj;
const getConfigObj = (state) => state.configObj;
const getMapObj = (state) => state.mapObj;
const getCardFontSizeSort = (state) => state.cardFontSizeSort;
const getCardHeightSort = (state) => state.cardHeightSort;
const getTopMargin = (state) => state.topMargin;
const getSetPresortNoReturn = (state) => state.setPresortNoReturn;
const getSetCurrentPage = (state) => state.setCurrentPage;
const getSetTopMargin = (state) => state.setTopMargin;
const getSetDisplayNextButton = (state) => state.setDisplayNextButton;

/* -------------------------------------------------------------------------- */
/* Component                                                                  */
/* -------------------------------------------------------------------------- */

const Sort = () => {
  // GLOBAL STATE
  const langObj = useSettingsStore(getLangObj);
  const mapObj = useSettingsStore(getMapObj);
  const configObj = useSettingsStore(getConfigObj);
  const storeCardFontSize = useStore(getCardFontSizeSort);
  const storeCardHeight = useStore(getCardHeightSort);
  const topMargin = useStore(getTopMargin);
  const setPresortNoReturn = useStore(getSetPresortNoReturn);
  const setCurrentPage = useStore(getSetCurrentPage);
  const setTopMargin = useStore(getSetTopMargin);
  const setDisplayNextButton = useStore(getSetDisplayNextButton);

  const imageSort = configObj.useImages;
  const headerBarColor = configObj.headerBarColor;
  const fontColor = configObj.defaultFontColor;

  // Persisted card sizes (set elsewhere in the app) take precedence over the
  // store values.
  const cardHeight = readStoredNumber("cardHeightSort") ?? storeCardHeight;
  const cardFontSize = readStoredNumber("fontSizeSort") ?? storeCardFontSize;

  // LOCAL STATE - viewport size, updated (debounced) on window resize
  const [dimensions, setDimensions] = useState(getViewport);

  // DERIVED VALUES (computed during render, not stored in state)
  const qlength = mapObj.qSortPattern?.length ?? 0;
  const columnWidth = qlength > 0 ? dimensions.width / qlength : 0;

  // Parse the HTML strings once per change instead of on every render.
  const sortDisagreement = useMemo(
    () => parseHtml(langObj.sortDisagreement),
    [langObj.sortDisagreement],
  );
  const sortAgreement = useMemo(
    () => parseHtml(langObj.sortAgreement),
    [langObj.sortAgreement],
  );
  const condOfInst = useMemo(
    () => parseHtml(langObj.condOfInst),
    [langObj.condOfInst],
  );

  // Show the "next" button on this page. Done in an effect so the global store
  // isn't updated while this component is rendering.
  useEffect(() => {
    setDisplayNextButton(true);
  }, [setDisplayNextButton]);

  // Subscribe to window resize once.
  useEffect(() => {
    const onResize = debounce(() => setDimensions(getViewport()), 200);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      onResize.cancel();
    };
  }, []);

  // Keep the grid's top margin in sync with the real height of the fixed title
  // bar. The height depends on how much the researcher wrote for the
  // "conditions of instruction", the font size, and the window width, so it is
  // measured rather than assumed. ResizeObserver covers all of those cases.
  const titleBarRef = useRef(null);
  useLayoutEffect(() => {
    const el = titleBarRef.current;
    if (!el) return undefined;

    const updateMargin = () => {
      const height = el.offsetHeight + 20;
      setTopMargin(height);
      writeStored("sortGridMarginTop", height);
    };

    updateMargin();

    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(updateMargin);
    observer.observe(el);
    return () => observer.disconnect();
  }, [setTopMargin]);

  // Page bookkeeping: mark the page as visited and track time on page.
  useEffect(() => {
    const startTime = Date.now();
    setPresortNoReturn(true);
    setCurrentPage("sort");
    writeStored("currentPage", "sort");

    return () => {
      calculateTimeOnPage(startTime, "sortPage", "sortPage");
    };
  }, [setPresortNoReturn, setCurrentPage]);

  const GridComponent = imageSort ? SortGridImages : SortGrid;
  const gridId = imageSort ? "sortGridImages" : "sortGridDiv";

  return (
    <>
      <PromptUnload />
      <SortHelpModal />
      <PreventSortNavModal />
      <SortingFinishedModal />
      <OverloadedColumnModal />
      <SortTitleBarContainer id="sortTitleBarContainer" ref={titleBarRef}>
        <SortTitleBar id="sortTitleBar" $background={headerBarColor}>
          <Disagree>{sortDisagreement}</Disagree>
          <CondOfInst $fontSize={configObj.condOfInstFontSize}>
            {condOfInst}
          </CondOfInst>
          <Agree>{sortAgreement}</Agree>
        </SortTitleBar>
        <SortColGuides columnWidth={columnWidth} />
      </SortTitleBarContainer>
      <SortGridContainer $marginTop={topMargin}>
        <GridComponent
          id={gridId}
          dimensions={dimensions}
          cardFontSize={cardFontSize}
          fontColor={fontColor}
          columnWidth={columnWidth}
          cardHeight={cardHeight}
        />
      </SortGridContainer>
    </>
  );
};

export default Sort;

/* -------------------------------------------------------------------------- */
/* Styles (transient `$` props keep them from leaking to the DOM)             */
/* -------------------------------------------------------------------------- */

const SortTitleBarContainer = styled.div`
  display: flex;
  flex-direction: column;
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 999;
`;

const SortTitleBar = styled.div`
  width: 100%;
  box-sizing: border-box;
  padding-left: 1.5vw;
  padding-right: 1.5vw;
  padding-bottom: 5px;
  display: inline-grid;
  grid-template-columns: 15% 1fr 15%;
  color: black;
  font-weight: bold;
  background-color: ${(props) => props.$background};
`;

const CondOfInst = styled.div`
  color: white;
  max-width: 80vw;
  font-size: ${(props) => `${props.$fontSize}px`};
  padding: 5px;
  border-radius: 5px;
  text-align: center;
  align-self: end;
`;

const Agree = styled.div`
  font-size: 22px;
  align-self: end;
  justify-self: end;
  color: white;
  padding-bottom: 5px;
  margin-right: 20px;
`;

const Disagree = styled.div`
  font-size: 22px;
  align-self: end;
  justify-self: start;
  color: white;
  padding-bottom: 5px;
`;

const SortGridContainer = styled.div`
  margin-top: ${(props) => `${props.$marginTop}px`};
  padding-bottom: 250px;
`;
