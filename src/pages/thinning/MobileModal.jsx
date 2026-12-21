// ** opt. 2024-12-21 **

import { useCallback, useEffect, useId, useRef, useState } from "react";
import ReactModal from "react-modal";
import styled from "styled-components";

import useStore from "../globalState/useStore";

// Retain the prior global scroll notification for other KADE consumers,
// but use independent local state for each instance's visual indicator.
export default function MobileModal({
  head,
  text,
  trigger,
  setTrigger,
  showArrow = true,
  id,
  onClose,
  closeLabel = "Close",
  closeOnOverlayClick = false,
}) {
  const generated = useId();
  const modalId = id || "mobileModal-" + generated;
  const setSharedBottom = useStore((s) => s.setM_hasScrolledBottom);
  const [atBottom, setAtBottom] = useState(true);
  const contentRef = useRef(null);
  const innerRef = useRef(null);
  const observerRef = useRef(null);
  const measure = useCallback(() => {
    const el = contentRef.current;
    if (!el) return;
    const bottom = el.scrollHeight - el.clientHeight - el.scrollTop <= 15;
    setAtBottom(bottom);
    setSharedBottom?.(bottom);
  }, [setSharedBottom]);
  const onAfterOpen = () => {
    if (!trigger) return;
    if (contentRef.current) contentRef.current.scrollTop = 0;
    measure();
    observerRef.current?.disconnect();
    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(measure);
      if (contentRef.current) observer.observe(contentRef.current);
      if (innerRef.current) observer.observe(innerRef.current);
      observerRef.current = observer;
    }
  };
  useEffect(() => {
    if (!trigger) return;
    return () => {
      observerRef.current?.disconnect();
      observerRef.current = null;
      setSharedBottom?.(false);
    };
  }, [trigger, setSharedBottom]);
  const requestClose = () => {
    setTrigger(false);
    onClose?.();
  };
  return (
    <ReactModal
      id={modalId}
      isOpen={!!trigger}
      onAfterOpen={onAfterOpen}
      onRequestClose={requestClose}
      shouldCloseOnOverlayClick={closeOnOverlayClick}
      aria={{ labelledby: modalId + "-title" }}
      ariaHideApp={false}
      bodyOpenClassName="modal-open"
      style={{
        content: {
          position: "absolute",
          top: "50%",
          left: "50%",
          right: "auto",
          bottom: "auto",
          transform: "translate(-50%, -50%)",
          padding: 0,
          border: "none",
          background: "transparent",
          width: "90%",
          maxWidth: 500,
          height: "auto",
          maxHeight: "85vh",
          display: "flex",
          flexDirection: "column",
          overflow: "visible",
        },
        overlay: { backgroundColor: "rgba(0,0,0,.75)", zIndex: 1000 },
      }}
    >
      <StyledModalContainer>
        <CloseDiv>
          <CloseButton type="button" aria-label={closeLabel} onClick={requestClose}>
            X
          </CloseButton>
        </CloseDiv>
        <ModalHeader id={modalId + "-title"}>
          {head || closeLabel}
          <hr />
        </ModalHeader>
        <ContentWrapper>
          <ScrollableArea ref={contentRef} onScroll={measure} tabIndex={0}>
            <div ref={innerRef}>
              {text}
              {showArrow && <BottomSpacer />}
            </div>
          </ScrollableArea>
          {showArrow && <BottomFadeOverlay $isAtBottom={atBottom} />}
        </ContentWrapper>
      </StyledModalContainer>
    </ReactModal>
  );
}

const StyledModalContainer = styled.div`
  display: flex;
  flex-direction: column;
  background-color: #ffffff;
  border-radius: 12px;
  width: 100%;

  /* This ensures the container shrinks to fit short text, 
     but stops growing at the max-height set by ReactModal */
  height: auto;
  max-height: 85vh;
  max-height: 85dvh;

  overflow: hidden;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.2);
  position: relative;
`;

const ModalHeader = styled.div`
  flex-shrink: 0;
  width: 100%;
  box-sizing: border-box;
  padding: 5px 20px 15px 20px;
  color: black;
  font-weight: 600;
  font-size: 20px;

  hr {
    margin-top: 15px;
    border: 0;
    border-top: 1px solid #eee;
  }
`;

const ContentWrapper = styled.div`
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 0; /* CRITICAL: Allows flex child to scroll properly */
  flex-grow: 1; /* Fills the rest of the modal height */
`;

const ScrollableArea = styled.div`
  /* We removed position: absolute. 
     Now it acts like a normal block that overflows when it gets too big */
  overflow-y: auto;
  min-height: 0;
  flex: 1 1 auto;
  padding: 0 20px;

  /* Mobile momentum scrolling */
  -webkit-overflow-scrolling: touch;
  overscroll-behavior: contain;
  overscroll-behavior-y: contain;
  -webkit-overflow-scrolling: touch;

  color: ${(props) => props.theme.mobileText || "#444"};
  line-height: 1.6;

  /* Hide scrollbars */
  scrollbar-width: thin;
  -ms-overflow-style: none;
`;

const BottomSpacer = styled.div`
  height: 20px; /* Ensures the last line of text isn't hidden behind the fade */
  width: 100%;
  flex-shrink: 0;
`;

const BottomFadeOverlay = styled.div`
  position: absolute;
  bottom: 0;
  left: 0;
  width: 100%;
  height: 42px;
  background: linear-gradient(to bottom, rgba(255, 255, 255, 0) 0%, rgba(255, 255, 255, 1) 100%);
  pointer-events: none;
  transition: opacity 0.3s ease-in-out;
  opacity: ${(props) => (props.$isAtBottom ? 0 : 1)};
  z-index: 2;
  border-bottom-left-radius: 12px;
  border-bottom-right-radius: 12px;
`;

const CloseButton = styled.button`
  background-color: #ff4d4d;
  color: white;
  border: none;
  border-bottom-left-radius: 12px;
  width: 50px;
  height: 44px;
  font-size: 18px;
  font-weight: bold;
  cursor: pointer;
  transition: background 0.2s;

  &:hover {
    background-color: #cc0000;
  }
`;

const CloseDiv = styled.div`
  flex-shrink: 0;
  display: flex;
  justify-content: flex-end;
  width: 100%;
`;
