// ** opt. 2024-12-21 **

import styled from "styled-components";

import HelpSymbol from "../../../assets/helpSymbol.svg?react";

const SortTitleBar = ({ background, conditionsOfInstruction, onHelpClick }) => {
  return (
    <TitleBarContainer $background={background}>
      {conditionsOfInstruction}
      <HelpContainer type="button" aria-label="Help" onClick={onHelpClick}>
        <HelpSymbol aria-hidden="true" />
      </HelpContainer>
    </TitleBarContainer>
  );
};

export default SortTitleBar;

const TitleBarContainer = styled.div`
  display: flex;
  width: 100%;
  box-sizing: border-box;
  gap: 8px;
  padding-left: 10px;
  padding-right: 1.5vw;
  padding-top: 5px;
  min-height: 30px;
  background-color: ${(props) => props.$background};
  justify-content: space-between;
  align-items: center;
  color: white;
  font-weight: bold;
  font-size: 4.5vw;
  user-select: none;
`;

const HelpContainer = styled.button`
  display: flex;
  justify-content: center;
  margin-right: 5px;
  align-items: center;
  padding: 0;
  flex: 0 0 44px;
  width: 44px;
  height: 44px;
  background: transparent;
  border: 0;
  cursor: pointer;
  svg {
    width: 24px;
    height: 24px;
  }
  color: black;
  font-size: 2.5vh;
  font-weight: bold;
  user-select: none;
`;
