// ** opt 2026-12-20 */

import { useEffect, useRef, useState } from "react";
import styled from "styled-components";
import useSettingsStore from "../../globalState/useSettingsStore";
import useStore from "../../globalState/useStore";
import calculateTimeOnPage from "../../utilities/calculateTimeOnPage";
import ConfirmationModal from "./ConfirmationModal";
import ThinningPreventNavModal from "./ThinningPreventNavModal";
import ThinHelpModal from "./ThinHelpModal";
import Instructions from "./Instructions";
import parseTranslation from "./parseTranslation";
import {
  loadThinningState,
  saveThinningState,
  toggleCard,
  completeStep,
  completeThinning,
} from "./thinningState.js";

const getInstructions = (step, lang) => {
  if (!step) return {};
  const positive = step.side === "right";
  const first = step.iteration === 1;
  return {
    part1: first
      ? parseTranslation(
          positive
            ? lang?.initialInstructionPart1
            : lang?.initialInstructionPartNeg1,
        )
      : "",
    part2:
      !first && positive ? parseTranslation(lang?.initialInstructionPart2) : "",
    part3:
      !first && !positive
        ? parseTranslation(lang?.initialInstructionPartNeg2)
        : parseTranslation(lang?.initialInstructionPart3),
  };
};

// Keep all navigation flags synchronized with persisted state, not the
// independently initialized flags in the store's individual slices.
function syncNavigation(state, failed = false) {
  const ready = !failed && Boolean(state);
  const complete = ready && state.status === "complete";
  useStore.setState({
    isThinningFinished: complete,
    isLeftSideFinished:
      ready && !state.steps.some((step) => step.side === "left"),
    isRightSideFinished:
      ready && !state.steps.some((step) => step.side === "right"),
  });
}

export default function Thinning() {
  const lang = useSettingsStore((state) => state.langObj);
  const config = useSettingsStore((state) => state.configObj);
  const setCurrentPage = useStore((state) => state.setCurrentPage);
  const setProgressScore = useStore((state) => state.setProgressScore);
  const setDisplayNextButton = useStore((state) => state.setDisplayNextButton);
  const fontSize = useStore((state) => state.cardFontSizeThin);
  const cardHeight = useStore((state) => state.cardHeightThin);
  const [state, setState] = useState(null);
  const [error, setError] = useState("");
  const current = useRef(null);
  const busy = useRef(false);
  const failed = useRef(false);

  const publish = (next) => {
    current.current = next;
    failed.current = false;
    setState(next);
    setError("");
    syncNavigation(next);
    setDisplayNextButton(true);
  };

  const reportError = (cause) => {
    console.error("Thinning could not be saved.", cause);
    failed.current = true;
    setError(
      "Unable to load or save the thinning data. Please try again. If the problem continues, contact the researcher before proceeding.",
    );
    syncNavigation(null, true);
    setDisplayNextButton(false);
  };

  const initialize = () => {
    try {
      let next = loadThinningState();
      if (next.status !== "complete" && next.steps.length === 0) {
        next = saveThinningState(completeThinning(next));
      }
      publish(next);
    } catch (cause) {
      reportError(cause);
    }
  };

  useEffect(() => {
    // Strict Mode may repeat mount effects; committed completion is recovered
    // without randomly placing the same statements a second time.
    initialize();
    // Only initialize once per mount; Retry explicitly calls initialize.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let start = Date.now();
    let sessionId;
    try {
      sessionId = localStorage.getItem("sessionId");
      localStorage.setItem("currentPage", "thin");
      setCurrentPage("thin");
      setProgressScore(35);
    } catch (cause) {
      console.error("Unable to initialize thinning page tracking.", cause);
    }
    const flush = () => {
      if (start === null) return;
      const started = start;
      start = null;
      try {
        if (localStorage.getItem("sessionId") === sessionId) {
          calculateTimeOnPage(started, "thinningPage", "thinningPage");
        }
      } catch (cause) {
        console.error("Unable to record thinning duration.", cause);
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

  // One browser unload guard; do not also mount PromptUnload on this page.
  useEffect(() => {
    const beforeUnload = (event) => {
      if (!failed.current && current.current?.status === "complete") return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, []);

  const step = state?.steps[0];
  const cards = step ? (step.side === "right" ? state.pos : state.neg) : [];
  const selectedNum = cards.filter((card) => card.selected === true).length;
  const requiredNum = step?.maxNum ?? 0;

  const isCurrentStep = (displayedStep) => {
    const latest = current.current?.steps[0];
    return (
      latest &&
      displayedStep &&
      latest.side === displayedStep.side &&
      latest.targetCol === displayedStep.targetCol &&
      latest.iteration === displayedStep.iteration &&
      latest.maxNum === displayedStep.maxNum
    );
  };

  const handleClick = (id, displayedStep) => {
    if (busy.current || failed.current || !isCurrentStep(displayedStep)) return;
    busy.current = true;
    try {
      publish(saveThinningState(toggleCard(current.current, id)));
    } catch (cause) {
      reportError(cause);
    } finally {
      busy.current = false;
    }
  };

  const handleConfirm = (displayedStep) => {
    const latest = current.current;
    if (busy.current || failed.current || !isCurrentStep(displayedStep)) return;
    const pool = displayedStep.side === "right" ? latest.pos : latest.neg;
    if (
      pool.filter((card) => card.selected === true).length !==
      displayedStep.maxNum
    )
      return;
    busy.current = true;
    try {
      let next = completeStep(latest);
      if (next.steps.length === 0) next = completeThinning(next);
      publish(saveThinningState(next));
    } catch (cause) {
      reportError(cause);
    } finally {
      busy.current = false;
    }
  };

  return (
    <>
      <ConfirmationModal />
      <ThinningPreventNavModal />
      <ThinHelpModal />
      <Header $background={config?.headerBarColor}>
        <HeaderTitle>{parseTranslation(lang?.thinPageTitle)}</HeaderTitle>
      </Header>
      <MainContent>
        {error ? (
          <FinalInstructionsContainer>
            <FinalInstructionsText role="alert">
              <p>{parseTranslation(lang?.thinningSaveError) || error}</p>
              <ActionButton type="button" $isActive onClick={initialize}>
                {parseTranslation(lang?.thinningRetryButton) || "Try again"}
              </ActionButton>
            </FinalInstructionsText>
          </FinalInstructionsContainer>
        ) : step ? (
          <ContentContainer>
            <InstructionsSection>
              <Instructions
                {...getInstructions(step, lang)}
                maxNum={requiredNum}
                selectedNum={selectedNum}
              />
              <ActionButton
                type="button"
                onClick={() => handleConfirm(step)}
                disabled={selectedNum !== requiredNum}
                $isActive={selectedNum === requiredNum}
              >
                {parseTranslation(lang?.thinPageSubmitButton)}
              </ActionButton>
            </InstructionsSection>
            <CardsGrid>
              {cards.map((item) => (
                <Card
                  key={item.id}
                  type="button"
                  aria-pressed={item.selected === true}
                  onClick={() => handleClick(item.id, step)}
                  $side={step.side}
                  $fontSize={fontSize}
                  $cardHeight={cardHeight}
                  $selected={item.selected === true}
                >
                  {item.selected && (
                    <SelectionMark aria-hidden="true">✓</SelectionMark>
                  )}
                  <CardText>{item.statement}</CardText>
                </Card>
              ))}
            </CardsGrid>
          </ContentContainer>
        ) : state?.status === "complete" ? (
          <FinalInstructionsContainer>
            <FinalInstructionsText>
              {parseTranslation(lang?.finalInstructions)}
            </FinalInstructionsText>
          </FinalInstructionsContainer>
        ) : null}
      </MainContent>
    </>
  );
}

const sideTheme = {
  right: {
    accent: "#16a34a",
    accentSoft: "#22c55e",
    bg: "linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)",
  },
  left: {
    accent: "#dc2626",
    accentSoft: "#f97316",
    bg: "linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%)",
  },
  neutral: {
    accent: "#94a3b8",
    accentSoft: "#cbd5e1",
    bg: "linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)",
  },
};

const getTheme = (side) => sideTheme[side] || sideTheme.neutral;

const Header = styled.header`
  position: sticky;
  top: 0;
  left: 0;
  right: 0;
  z-index: 1000;
  background: ${(props) => props.$background};
  backdrop-filter: blur(10px);
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  box-shadow: 0 2px 20px rgba(0, 0, 0, 0.1);

  @media (max-width: 768px) {
    box-shadow: 0 1px 10px rgba(0, 0, 0, 0.05);
  }
`;

const HeaderTitle = styled.h1`
  color: white;
  font-weight: 700;
  font-size: clamp(1.2rem, 4vw, 1.75rem);
  margin: 0;
  padding: 1rem 1.5rem;
  text-align: center;
  letter-spacing: -0.025em;

  @media (max-width: 768px) {
    padding: 0.75rem 1rem;
  }
`;

const MainContent = styled.main`
  padding-top: 0;
  min-height: 100vh;
  background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);

  @media (max-width: 768px) {
    padding-top: 0;
  }
`;

const ContentContainer = styled.div`
  max-width: 1400px;
  margin: 0 auto;
  padding: 2rem;
  display: flex;
  flex-direction: column;
  gap: 2rem;

  @media (max-width: 768px) {
    padding: 1rem;
    gap: 1.5rem;
  }
`;

const InstructionsSection = styled.section`
  background: white;
  border-radius: 16px;
  padding: 2rem;
  box-shadow:
    0 4px 6px -1px rgba(0, 0, 0, 0.1),
    0 2px 4px -1px rgba(0, 0, 0, 0.06);
  border: 1px solid rgba(226, 232, 240, 0.8);
  display: flex;
  flex-direction: column;
  min-height: 400px;
  height: auto;
  align-items: center;
  gap: 1.5rem;
  text-align: center;

  @media (max-width: 768px) {
    padding: 1.5rem;
    border-radius: 12px;
  }
`;

const ActionButton = styled.button`
  background: ${(props) =>
    props.$isActive
      ? "linear-gradient(135deg, #367ab7 0%, #367ab7 100%)"
      : "linear-gradient(135deg, #e5e7eb 0%, #d1d5db 100%)"};
  color: ${(props) => (props.$isActive ? "white" : "#6b7280")};
  border: none;
  border-radius: 12px;
  padding: 0.75rem 2rem;
  font-size: 1.1rem;
  font-weight: 600;
  cursor: ${(props) => (props.$isActive ? "pointer" : "not-allowed")};
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  min-width: 140px;
  box-shadow: ${(props) =>
    props.$isActive
      ? "0 4px 14px 0 rgba(54,122,183,0.3)"
      : "0 2px 4px 0 rgba(0, 0, 0, 0.05)"};

  &:hover:not(:disabled) {
    transform: translateY(-2px);
    box-shadow: ${(props) =>
      props.$isActive
        ? "0 8px 25px 0 rgba(54,122,183,0.4)"
        : "0 4px 12px 0 rgba(0, 0, 0, 0.1)"};
  }

  /* FIX: give :active a distinct, "pressed" feel instead of repeating
     the same translateY(-2px) used on :hover. */
  &:active:not(:disabled) {
    transform: translateY(0) scale(0.97);
  }

  @media (max-width: 768px) {
    padding: 0.625rem 1.5rem;
    font-size: 1rem;
    min-width: 120px;
  }
  &:focus-visible {
    outline: 3px solid #1d4ed8;
    outline-offset: 3px;
  }
  @media (prefers-reduced-motion: reduce) {
    transition: none;
    &:hover,
    &:active {
      transform: none;
    }
  }
`;

const CardsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 1rem;
  padding: 0;
  margin-bottom: 100px;

  @media (max-width: 1200px) {
    grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  }

  @media (max-width: 768px) {
    grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
    gap: 0.75rem;
  }

  @media (max-width: 480px) {
    grid-template-columns: repeat(auto-fill, minmax(min(140px, 100%), 1fr));
    gap: 0.5rem;
  }
`;

const Card = styled.button`
  background: ${(props) =>
    props.$selected ? "#fef9c3" : getTheme(props.$side).bg};
  border: 2px solid
    ${(props) =>
      props.$selected ? "#eab308" : getTheme(props.$side).accentSoft};
  border-radius: 12px;
  padding: 1rem;
  min-height: ${(props) => Math.max(Number(props.$cardHeight) || 120, 120)}px;
  width: 100%;
  box-sizing: border-box;
  font-family: inherit;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  cursor: pointer;
  user-select: none;
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  font-size: ${(props) => Number(props.$fontSize) || 14}px;
  font-weight: 500;
  color: #1f2937;
  line-height: 1.4;
  overflow-wrap: anywhere;
  padding-top: 1.75rem;
  position: relative;

  /* Selected state reads as a colored ring + soft fill rather than a
     flat saturated yellow block, so it stays legible against the
     pastel side colors instead of clashing with them. */
  box-shadow: ${(props) =>
    props.$selected ? "0 0 0 2px rgba(234, 179, 8, 0.35)" : "none"};

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 25px rgba(0, 0, 0, 0.1);
    border-color: ${(props) =>
      props.$selected ? "#ca8a04" : getTheme(props.$side).accent};
  }

  &:active {
    transform: translateY(0) scale(0.98);
  }

  @media (max-width: 768px) {
    padding: 0.75rem;
    min-height: ${(props) =>
      Math.max((Number(props.$cardHeight) || 120) * 0.9, 100)}px;
    border-radius: 8px;

    &:hover {
      transform: translateY(-2px);
    }
  }
  &:focus-visible {
    outline: 3px solid #1d4ed8;
    outline-offset: 3px;
  }
  @media (prefers-reduced-motion: reduce) {
    transition: none;
    &:hover,
    &:active {
      transform: none;
    }
  }
`;

const FinalInstructionsContainer = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: calc(100vh - 120px);
  padding: 2rem;

  @media (max-width: 768px) {
    padding: 1rem;
  }
`;

const FinalInstructionsText = styled.div`
  background: white;
  border-radius: 16px;
  padding: 3rem;
  max-width: 600px;
  width: 100%;
  text-align: center;
  font-size: clamp(1.125rem, 3vw, 1.5rem);
  color: #1f2937;
  line-height: 1.6;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.1);
  border: 1px solid rgba(226, 232, 240, 0.8);

  @media (max-width: 768px) {
    padding: 2rem;
    border-radius: 12px;
  }
`;

const CardText = styled.span`
  min-width: 0;
  overflow-wrap: anywhere;
`;
const SelectionMark = styled.span`
  position: absolute;
  top: 0.35rem;
  right: 0.6rem;
  color: #854d0e;
  font-size: 1rem;
  font-weight: bold;
`;
