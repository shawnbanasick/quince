import "react-responsive-modal/styles.css";
import { Modal } from "react-responsive-modal";
import styled from "styled-components";
import { renderHTML } from "./SurveyQuestionFrame";

// Separate desktop and mobile modal presentation, with shared safe text rendering.
export default function SurveyDesktopModal({ id, open, onClose, head, text, fallbackHead }) {
  return (
    <Modal className="customModal" open={Boolean(open)} onClose={onClose}
      ariaLabelledby={id + "-title"} ariaDescribedby={id + "-body"} center>
      <ModalHeader id={id + "-title"}>{renderHTML(head) || fallbackHead}</ModalHeader>
      <hr />
      <ModalContent id={id + "-body"}>{renderHTML(text)}</ModalContent>
    </Modal>
  );
}
const ModalHeader = styled.div`
  font-size: 24px;
  line-height: 1.42;
  padding: 10px 0;
  margin-top: 25px;
  overflow-wrap: anywhere;
`;
const ModalContent = styled.div`
  margin-top: 15px;
  overflow-wrap: anywhere;
`;
