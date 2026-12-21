// ** opt. 2024-12-21 **

import styled from "styled-components";
import "react-responsive-modal/styles.css";
import { Modal } from "react-responsive-modal";
import ReactHtmlParser from "html-react-parser";

import useSettingsStore from "../../globalState/useSettingsStore";
import useStore from "../../globalState/useStore";

import decodeHTML from "../../utilities/decodeHTML";

// Selectors
const getLangObj = (state) => state.langObj;
const getTriggerMobileThinMoveTopModal = (state) => state.triggerMobileThinMoveTopModal;
const getSetTriggerMobileThinMoveTopModal = (state) => state.setTriggerMobileThinMoveTopModal;

const MobileThinTopModal = ({ onClick }) => {
  // *** STATE
  const langObj = useSettingsStore(getLangObj) ?? {};
  const triggerMobileThinMoveTopModal = useStore(getTriggerMobileThinMoveTopModal);
  const setTriggerMobileThinMoveTopModal = useStore(getSetTriggerMobileThinMoveTopModal);

  // *** LANGUAGE TRANSLATIONS
  const moveTopMobileHead =
    ReactHtmlParser(decodeHTML(langObj.moveTopMobileHead ?? "Move selected cards to top")) || "";
  const moveTopMobileText = ReactHtmlParser(decodeHTML(langObj.moveAllTopMobileText ?? "")) || "";
  const okButtonText = ReactHtmlParser(decodeHTML(langObj.moveTopMobileButtonOK ?? "OK")) || "";
  const cancelButtonText = ReactHtmlParser(decodeHTML(langObj.mobileModalButtonCancel ?? "Cancel")) || "";

  // *** HANDLERS
  const handleCloseModal = () => {
    setTriggerMobileThinMoveTopModal(false);
  };

  const handleConfirm = () => {
    onClick?.();
    handleCloseModal();
  };

  const customCloseIcon = (
    <CloseIconContainer>
      <CloseIcon aria-hidden="true">×</CloseIcon>
    </CloseIconContainer>
  );

  return (
    <Modal
      open={triggerMobileThinMoveTopModal}
      onClose={handleCloseModal}
      center
      closeIcon={customCloseIcon}
      closeOnOverlayClick={false}
      classNames={{
        modal: "custom-move-all-modal-height",
        overlay: "mobile-thin-modal-overlay",
      }}
      styles={{
        modal: { maxHeight: "90vh", overflowY: "auto" },
        overlay: {
          backgroundColor: "rgba(0, 0, 0, 0.6)",
          backdropFilter: "blur(4px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        },
      }}
    >
      <ModalContainer data-testid="mobileThinMoveTopModalDiv">
        <ModalHeader>
          <HeaderText>{moveTopMobileHead}</HeaderText>
          <HeaderDivider />
        </ModalHeader>

        <ModalBody>
          <ContentText>{moveTopMobileText}</ContentText>

          <ButtonGroup>
            <CancelButton type="button" onClick={handleCloseModal}>
              {cancelButtonText}
            </CancelButton>
            <ConfirmButton type="button" onClick={handleConfirm}>
              {okButtonText}
            </ConfirmButton>
          </ButtonGroup>
        </ModalBody>
      </ModalContainer>
    </Modal>
  );
};

export default MobileThinTopModal;

// *** STYLED COMPONENTS ***

const ModalContainer = styled.div`
  display: flex;
  flex-direction: column;
  background: linear-gradient(135deg, #ffffff 0%, #f8f9fa 100%);
  height: auto;
  max-height: 80vh;
  max-height: 80dvh;
  width: 100%;
  position: relative;
  overflow: hidden;
`;

const ModalHeader = styled.header`
  padding: 48px 20px 0 20px;
  text-align: center;
  background: white;
  flex-shrink: 0;
`;

const HeaderText = styled.h2`
  margin: 0 0 12px 0;
  font-size: clamp(1.1rem, 4vw, 1.3rem);
  font-weight: 600;
  color: #1f2937;
  line-height: 1.3;
`;

const HeaderDivider = styled.div`
  height: 2px;
  background: linear-gradient(90deg, transparent, #e5e7eb, transparent);
  margin: 0 -20px;
`;

const ModalBody = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 16px 20px 20px;
  gap: 16px;
  align-items: center;
  justify-content: space-between;
  min-height: 0;
  overflow: hidden;
`;

const ContentText = styled.div`
  font-size: clamp(1rem, 3.5vw, 1.125rem);
  line-height: 1.6;
  color: #4b5563;
  text-align: center;
  margin: 0;
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  overflow-wrap: anywhere;
`;

const ButtonGroup = styled.div`
  display: flex;
  gap: 12px;
  width: 100%;
  max-width: 280px;
  flex-shrink: 0;
  flex-wrap: wrap;
`;

const BaseButton = styled.button`
  flex: 1;
  padding: 10px 16px;
  border-radius: 8px;
  border: none;
  font-weight: 600;
  font-size: 0.95rem;
  cursor: pointer;
  transition: all 0.2s ease-in-out;
  position: relative;
  overflow: hidden;

  &:focus {
    outline: 2px solid #3b82f6;
    outline-offset: 2px;
  }

  &:active {
    transform: translateY(1px);
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
    transform: none !important;
  }
`;

const CancelButton = styled(BaseButton)`
  background: #f3f4f6;
  color: #6b7280;
  border: 1px solid #d1d5db;

  &:hover:not(:disabled) {
    background: #e5e7eb;
    color: #4b5563;
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  }
`;

const ConfirmButton = styled(BaseButton)`
  background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%);
  color: white;
  box-shadow: 0 2px 8px rgba(59, 130, 246, 0.3);

  &:hover:not(:disabled) {
    background: linear-gradient(135deg, #2563eb 0%, #1e40af 100%);
    transform: translateY(-1px);
    box-shadow: 0 6px 16px rgba(59, 130, 246, 0.4);
  }
`;

const CloseIconContainer = styled.div`
  display: flex;
`;

const CloseIcon = styled.div`
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
  color: white;
  border: none;
  width: 44px;
  height: 44px;
  font-size: 24px;
  font-weight: 300;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  border-bottom-left-radius: 8px;
  border-top-right-radius: 12px;
  transition: all 0.2s ease-in-out;
  box-shadow: 0 2px 8px rgba(239, 68, 68, 0.3);

  &:hover {
    background: linear-gradient(135deg, #dc2626 0%, #b91c1c 100%);
    transform: scale(1.05);
    box-shadow: 0 4px 12px rgba(239, 68, 68, 0.4);
  }

  &:active {
    transform: scale(0.95);
  }

  &:focus {
    outline: 2px solid #fca5a5;
    outline-offset: 2px;
  }
`;
