// ** opt 2026-12-20 */

import React from "react";
import "react-responsive-modal/styles.css";
import { Modal } from "react-responsive-modal";
import styled from "styled-components";

export default function PresortMessageModal({
  open,
  onClose,
  heading,
  content,
  headingId,
}) {
  return (
    <Modal
      className="customModal"
      open={Boolean(open)}
      onClose={onClose}
      center
      aria-labelledby={headingId}
    >
      <ModalHeader id={headingId} role="heading" aria-level={2}>
        {heading}
      </ModalHeader>
      <hr />
      <ModalContent>{content}</ModalContent>
      <CloseRow>
        <button type="button" onClick={onClose}>
          OK
        </button>
      </CloseRow>
    </Modal>
  );
}

const ModalHeader = styled.div`
  font-size: 24px;
  line-height: 1.42;
  padding: 10px 0;
`;
const ModalContent = styled.div`
  margin-top: 15px;
  font-size: calc(12px + 0.9vw);
  padding: 15px;
`;
const CloseRow = styled.div`
  display: flex;
  justify-content: flex-end;
  padding: 0 15px 10px;
  button {
    padding: 6px 18px;
    cursor: pointer;
  }
`;
