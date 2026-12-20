// ** opt 2026-12-20 */

import { useId } from "react";
import "react-responsive-modal/styles.css";
import { Modal } from "react-responsive-modal";
import styled from "styled-components";

export default function ThinningModal({
  open,
  onClose,
  heading,
  content,
  padded,
}) {
  const headingId = useId();
  return (
    <Modal
      open={Boolean(open)}
      onClose={onClose}
      center
      classNames={{ modal: "customModal" }}
      aria-labelledby={headingId}
    >
      <ModalHeader id={headingId}>{heading}</ModalHeader>
      <hr />
      <ModalContent $padded={padded}>{content}</ModalContent>
    </Modal>
  );
}
const ModalHeader = styled.h2`
  font-size: 24px;
  font-weight: normal;
  line-height: 1.42;
  padding: 10px 0;
  margin: 0;
`;
const ModalContent = styled.div`
  margin-top: 15px;
  font-size: ${({ $padded }) => ($padded ? "calc(12px + 0.9vw)" : "inherit")};
  padding: ${({ $padded }) => ($padded ? "15px" : "0")};
`;
