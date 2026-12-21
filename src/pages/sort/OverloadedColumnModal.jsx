import "react-responsive-modal/styles.css";
import { Modal } from "react-responsive-modal";
import styled from "styled-components";
import ReactHtmlParser from "html-react-parser";
import decodeHTML from "../../utilities/decodeHTML";
import useSettingsStore from "../../globalState/useSettingsStore";
import useStore from "../../globalState/useStore";

const getLangObj = (state) => state.langObj;
const getTriggerModalOpen = (state) => state.triggerSortOverloadedColumnModal;
const getSetTrigOverColModal = (state) => state.setTriggerSortOverloadedColumnModal;

const OverloadedColumnModal = () => {
  // STATE
  const langObj = useSettingsStore(getLangObj);
  const triggerModalOpen = useStore(getTriggerModalOpen);
  const setTriggerSortOverloadedColumnModal = useStore(getSetTrigOverColModal);

  const modalHead = ReactHtmlParser(decodeHTML(langObj.sortOverloadedColumnModalHead)) || "Overloaded Column";
  const modalText =
    ReactHtmlParser(decodeHTML(langObj.sortOverloadedColumnModalText)) ||
    "Please move some items to another column to reduce the number of items in this column.";

  // const onOpenModal = () => setOpen(true);
  const onCloseModal = () => {
    setTriggerSortOverloadedColumnModal(false);
  };

  return (
    <Modal className="customModal" id="overloadedColumnModal" open={triggerModalOpen} onClose={onCloseModal} center>
      <ModalHeader>{modalHead}</ModalHeader>
      <hr />
      <ModalContent>{modalText}</ModalContent>
    </Modal>
  );
};

export default OverloadedColumnModal;

const ModalHeader = styled.div`
  font-size: 24px;
  line-height: 1.42;
  padding: 10px 0px 10px 0px;

  hr {
    color: black;
  }
`;

const ModalContent = styled.div`
  margin-top: 15px;
`;

// react-responsive-modal-overlay
