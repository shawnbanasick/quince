// ** opt 2024-06-19 */

import ReactModal from "react-modal";
import styled from "styled-components";
import ReactHtmlParser from "html-react-parser";
import decodeHTML from "../../utilities/decodeHTML";
import useSettingsStore from "../../globalState/useSettingsStore";
import useStore from "../../globalState/useStore";
import MobileStatementBox from "./MobileStatementBox";
import MobilePresortButtons from "./MobilePresortButtons";
import mobileCardColor from "./mobileCardColor";
import { useState } from "react";

const parse = (value) => ReactHtmlParser(decodeHTML(value ?? "") || "");
const plain = (value) =>
  String(decodeHTML(value ?? "") ?? "").replace(/<[^>]*>/g, "");

const RedoContent = ({
  statement,
  clickFunction,
  onClose,
  lang,
  mapObj,
  fontSize,
  error,
}) => {
  const [value, setValue] = useState(Number(statement.psValue));
  return (
    <>
      <CloseRow>
        <ModalButton
          type="button"
          aria-label={plain(lang.mobileModalButtonCancel) || "Close"}
          onClick={onClose}
        >
          ×
        </ModalButton>
      </CloseRow>
      <Heading id="mobilePresortRedoHeading">
        {parse(lang.mobilePresortRedoModalHead)}
      </Heading>
      <MobileStatementBox
        statement={statement.statement}
        fontSize={+fontSize}
        backgroundColor={mobileCardColor(value, mapObj)}
      />
      <Labels>
        <span>{parse(lang.mobilePresortAssignLeft)}</span>
        <span>{parse(lang.mobilePresortAssignRight)}</span>
      </Labels>
      <MobilePresortButtons
        mapObj={mapObj}
        onAssign={setValue}
        selected={value}
        redo
        labels={[
          plain(lang.mobilePresortAssignLeft),
          "Neutral",
          plain(lang.mobilePresortAssignRight),
        ]}
      />
      {error && <p role="alert">{error}</p>}
      <Actions>
        <ModalButton type="button" onClick={onClose}>
          {parse(lang.mobileModalButtonCancel)}
        </ModalButton>
        <ModalButton
          type="button"
          disabled={![-2, 0, 2].includes(value)}
          onClick={() => clickFunction(value)}
        >
          {parse(lang.mobilePresortRedoModalConfirmButton)}
        </ModalButton>
      </Actions>
    </>
  );
};

const MobilePresortRedoModal = ({
  statement,
  clickFunction,
  onClose,
  error,
}) => {
  const lang = useSettingsStore((state) => state.langObj);
  const mapObj = useSettingsStore((state) => state.mapObj);
  const open = useStore((state) => state.triggerMobilePresortRedoModal);
  const fontSize = useStore((state) => state.mobilePresortFontSize);
  return (
    <ReactModal
      isOpen={Boolean(open && statement)}
      onRequestClose={onClose}
      aria={{ labelledby: "mobilePresortRedoHeading" }}
      overlayClassName="Overlay"
      style={customStyles}
    >
      {open && statement && (
        <RedoContent
          key={statement.id}
          statement={statement}
          clickFunction={clickFunction}
          onClose={onClose}
          lang={lang ?? {}}
          mapObj={mapObj}
          fontSize={fontSize}
          error={error}
        />
      )}
    </ReactModal>
  );
};

export default MobilePresortRedoModal;

const customStyles = {
  content: {
    position: "absolute",
    inset: "50% auto auto 50%",
    transform: "translate(-50%, -50%)",
    width: "90vw",
    maxHeight: "85vh",
    boxSizing: "border-box",
    display: "flex",
    alignItems: "center",
    flexDirection: "column",
    backgroundColor: "#fff",
    borderRadius: "10px",
    padding: "10px",
    overflowY: "auto",
  },
};
const Heading = styled.h2`
  font-size: 1.4rem;
  text-align: center;
  margin: 10px 0;
`;
const Labels = styled.div`
  display: flex;
  width: 100%;
  justify-content: space-between;
  margin: 8px 0 0;
  text-align: center;
  font-size: 1.5vh;
  span {
    max-width: 45%;
  }
`;
const Actions = styled.div`
  display: flex;
  width: 100%;
  gap: 10px;
  justify-content: space-around;
  flex-shrink: 0;
`;
const ModalButton = styled.button`
  padding: 8px;
  min-height: 44px;
  min-width: 100px;
  border: 1px solid #d3d3d3;
  border-radius: 5px;
  background-color: #dedede;
  color: ${({ theme }) => theme.mobileText};
  font-weight: bold;
  font-size: 1rem;
  cursor: pointer;
`;

const CloseRow = styled.div`
  display: flex;
  justify-content: flex-end;
  width: 100%;
  button {
    min-width: 44px;
  }
`;
