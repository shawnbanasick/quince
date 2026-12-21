// ** opt. 2024-12-21 **

import "react-responsive-modal/styles.css";
import { Modal } from "react-responsive-modal";
import styled from "styled-components";
import ReactHtmlParser from "html-react-parser";

import useSettingsStore from "../../globalState/useSettingsStore";
import useStore from "../../globalState/useStore";

import decodeHTML from "../../utilities/decodeHTML";

const getLangObj = (state) => state.langObj;
const getTriggerModal = (state) => state.triggerMobileSortScrollBottomModal;
const getSetTriggerModal = (state) => state.setTriggerMobileSortScrollBottomModal;

const MobileSortScrollBottomModal = () => {
  // STATE
  const langObj = useSettingsStore(getLangObj);
  const triggerModal = useStore(getTriggerModal);
  const setTriggerModal = useStore(getSetTriggerModal);

  const ModalHead = ReactHtmlParser(decodeHTML(String(langObj?.mobileSortScrollBottomModalHead ?? "")) ?? "") || "";
  const ModalText = ReactHtmlParser(decodeHTML(String(langObj?.mobileSortScrollBottomModalText ?? "")) ?? "") || "";

  const onCloseModal = () => {
    setTriggerModal(false);
  };

  return (
    <Modal
      id="sortScrollBottomModal"
      className="sortCustomModal"
      open={triggerModal}
      onClose={onCloseModal}
      closeOnOverlayClick={false}
      center
    >
      <ModalHeader>{ModalHead}</ModalHeader>
      <hr />
      <ModalContent>{ModalText}</ModalContent>
    </Modal>
  );
};

export default MobileSortScrollBottomModal;

const ModalHeader = styled.div`
  font-size: 24px;
  line-height: 1.42;
  padding: 10px 0px 10px 0px;
  margin-top: 25px;
  hr {
    color: black;
  }
`;

const ModalContent = styled.div`
  margin-top: 15px;
`;

// react-responsive-modal-overlay
