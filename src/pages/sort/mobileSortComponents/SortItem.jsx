// ** opt. 2024-12-21 **

import styled from "styled-components";

import DownArrows from "../../../assets/downArrows.svg?react";
import UpArrows from "../../../assets/upArrows.svg?react";

const SortItem = ({ item, fontSize, onCardSelected, onClickUp, onClickDown }) => {
  const { color, value, header } = item.characteristics;
  const selectCard = () =>
    onCardSelected({
      id: item.id,
      statement: item.statement,
      color,
      index: item.externalIndex,
      groupNumber: value,
      fontSize,
      header,
    });

  return (
    <ItemContainer>
      <DownArrowContainer
        type="button"
        aria-label="Move statement down"
        disabled={!item.canMoveDown}
        onClick={() => onClickDown(item.id)}
        $color={color}
      >
        <DownArrows aria-hidden="true" />
      </DownArrowContainer>

      <InternalButton
        type="button"
        aria-pressed={!!item.selected}
        onClick={selectCard}
        $fontSize={fontSize}
        $color={item.selected ? "lightyellow" : color}
      >
        <span>{item.statement}</span>
      </InternalButton>

      <UpArrowContainer
        type="button"
        aria-label="Move statement up"
        disabled={!item.canMoveUp}
        onClick={() => onClickUp(item.id)}
        $color={color}
      >
        <UpArrows aria-hidden="true" />
      </UpArrowContainer>
    </ItemContainer>
  );
};

export default SortItem;

const ItemContainer = styled.div`
  display: flex;
  align-items: stretch;
  min-height: 10vh;
  flex-direction: row;
  user-select: none;
  width: 96%;
`;

const InternalButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: ${({ $color }) => $color};
  font-family: inherit;
  flex: 1;
  min-width: 0;
  min-height: 10vh;
  font-size: ${({ $fontSize }) => `max(12px, ${$fontSize}vh)`};
  font-size: ${({ $fontSize }) => `max(12px, ${$fontSize}dvh)`};
  text-align: center;
  color: ${({ theme }) => theme.mobileText};
  border: 1px solid #36454f;
  border-radius: 8px;
  padding: 5px;
  overflow-wrap: anywhere;
  transition: background-color 300ms linear;
  user-select: none;
  cursor: pointer;
`;

const ArrowButton = styled.button`
  display: flex;
  flex: 0 0 10vw;
  min-width: 36px;
  background-color: ${({ $color }) => $color};
  justify-content: center;
  align-items: center;
  padding: 4px;
  border: 0;
  cursor: pointer;
  svg {
    pointer-events: none;
    opacity: 0.95;
    max-width: 100%;
  }
  &:disabled {
    cursor: default;
    opacity: 0.35;
  }
`;

const UpArrowContainer = styled(ArrowButton)`
  border-radius: 0 3px 3px 0;
`;

const DownArrowContainer = styled(ArrowButton)`
  border-radius: 3px 0 0 3px;
`;
