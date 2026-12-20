// ** opt 2024-06-19 */

import styled from "styled-components";
import useStore from "../../globalState/useStore";
import useSettingsStore from "../../globalState/useSettingsStore";
import RedoArrow from "../../assets/redoArrow.svg?react";
import mobileCardColor from "./mobileCardColor";

const MobilePreviousAssignmentBox = ({ statements, onClick, redoLabel }) => {
  const fontSize = useStore((state) => state.mobilePresortFontSize);
  const viewSize = useStore((state) => state.mobilePresortViewSize);
  const mapObj = useSettingsStore((state) => state.mapObj);
  return (
    <Container $viewSize={+viewSize > 0 ? +viewSize : 30}>
      {statements.map((item) => (
        <InternalDiv
          key={item.id}
          $fontSize={+fontSize > 0 ? +fontSize : 2.5}
          $color={mobileCardColor(item.psValue, mapObj)}
        >
          <ArrowContainer
            type="button"
            aria-label={redoLabel || "Reassign statement"}
            onClick={() => onClick(item)}
          >
            <RedoArrow aria-hidden="true" />
          </ArrowContainer>
          <Statement>{item.statement}</Statement>
        </InternalDiv>
      ))}
    </Container>
  );
};

export default MobilePreviousAssignmentBox;

const Container = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  box-sizing: border-box;
  margin-top: 10px;
  background-color: #e5e5e5;
  width: 90vw;
  height: ${({ $viewSize }) => `${$viewSize}vh`};
  flex-shrink: 0;
  gap: 15px;
  overflow-x: hidden;
  overflow-y: auto;
  padding: 10px 5px;
  border-radius: 5px;
  border: 1px solid #36454f;
  color: ${({ theme }) => theme.mobileText};
`;
const InternalDiv = styled.div`
  display: flex;
  align-items: center;
  flex-shrink: 0;
  background-color: ${({ $color }) => $color};
  width: 100%;
  box-sizing: border-box;
  min-height: 8vh;
  font-size: ${({ $fontSize }) => `${$fontSize}vh`};
  border-radius: 3px;
  text-align: center;
  outline: 1px solid #36454f;
  padding: 5px;
`;
const Statement = styled.div`
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
`;
const ArrowContainer = styled.button`
  display: grid;
  place-items: center;
  flex: 0 0 44px;
  min-height: 44px;
  margin-right: 5px;
  border: 0;
  background: transparent;
  cursor: pointer;
  touch-action: manipulation;
  svg {
    width: 20px;
    height: 20px;
  }
`;
