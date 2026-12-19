//** SortColumn.jsx - A single column in the main sorting grid. opt 2026-12-19*/

import React, { useEffect } from "react";
import {
  Droppable,
  Draggable,
} from "@atlaskit/pragmatic-drag-and-drop-react-beautiful-dnd-migration";
import styled, { keyframes, css } from "styled-components";
import getItemStyle from "./getItemStyle";
import getListStyle from "./getListStyle";
import ReactHtmlParser from "html-react-parser";
import decodeHTML from "../../utilities/decodeHTML";
import useStore from "../../globalState/useStore";

/* eslint react/prop-types: 0 */

const EMPTY_CARDS = [];

const DragOverSync = ({ isDraggingOver, columnId, sortValue }) => {
  useEffect(() => {
    if (isDraggingOver) {
      useStore.setState({
        draggingOverColumnId: columnId,
        currentSortValue: sortValue,
      });
    }
  }, [isDraggingOver, columnId, sortValue]);

  return null;
};

const SortColumn = (props) => {
  const {
    forcedSorts,
    columnWidth,
    cardHeight,
    columnId,
    sortValue,
    columnStatementsArray = EMPTY_CARDS,
    columnColor,
    cardFontSize,
    greenCardColor,
    yellowCardColor,
    pinkCardColor,
    fontColor,
    lastDroppedCard,
  } = props;

  return (
    <SortColumnsDiv
      className="sortColumnsDiv"
      id={`sortColumnsDiv-${columnId}`}
    >
      <Droppable droppableId={columnId} direction="vertical">
        {(provided, snapshot) => (
          <DroppableColDiv
            className="DroppableColDiv"
            id={`DroppableColDiv-${columnId}`}
            ref={provided.innerRef}
            {...provided.droppableProps}
            style={getListStyle(
              snapshot.isDraggingOver,
              { ...props, columnStatementsArray },
              forcedSorts,
              columnWidth,
              columnColor,
            )}
          >
            <DragOverSync
              isDraggingOver={snapshot.isDraggingOver}
              columnId={columnId}
              sortValue={sortValue}
            />
            {columnStatementsArray.map((item, index) => {
              const statementHtml = ReactHtmlParser(
                `<div>${decodeHTML(item.statement)}</div>`,
              );
              return (
                <Draggable
                  key={item.id}
                  draggableId={item.id}
                  cardColor={item.cardColor}
                  index={index}
                >
                  {(provided, snapshot) => (
                    <StatementDiv
                      className="StatementDiv"
                      id={`StatementDiv-${item.id}`}
                      data-statement-id={item.id}
                      ref={provided.innerRef}
                      {...provided.draggableProps}
                      {...provided.dragHandleProps}
                      $cardHeight={cardHeight}
                      $fontSize={cardFontSize}
                      $justDropped={
                        lastDroppedCard === item.id && !snapshot.isDragging
                      }
                      style={getItemStyle(
                        snapshot.isDragging,
                        provided.draggableProps.style,
                        columnWidth,
                        cardHeight,
                        cardFontSize,
                        `${item.cardColor}`,
                        greenCardColor,
                        yellowCardColor,
                        pinkCardColor,
                        fontColor,
                      )}
                    >
                      {statementHtml}
                    </StatementDiv>
                  )}
                </Draggable>
              );
            })}
            {provided.placeholder}
          </DroppableColDiv>
        )}
      </Droppable>
    </SortColumnsDiv>
  );
};

export default React.memo(SortColumn);

const SortColumnsDiv = styled.div`
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
`;

const DroppableColDiv = styled.div`
  justify-items: center;

  @media (prefers-reduced-motion: reduce) {
    transition: none !important;
  }
`;

const cardDropAnimation = keyframes`
  0% {
    scale: 1.04;
    box-shadow: 0 6px 16px rgba(0, 0, 0, 0.22);
  }
  60% {
    scale: 0.99;
    box-shadow: 0 2px 5px rgba(0, 0, 0, 0.10);
  }
  100% {
    scale: 1;
  }
`;

const StatementDiv = styled.div`
  display: flex;
  width: 96%;
  margin-left: 2%;
  margin-bottom: 5px !important;
  height: ${(props) => props.$cardHeight}px;
  font-size: calc(${(props) => props.$fontSize}px + 1.3vw);
  justify-content: center;
  cursor: grab;
  user-select: none;

  &:active {
    cursor: grabbing;
  }

  &:focus-visible {
    outline: 2px solid #2684ff;
    outline-offset: 2px;
  }

  ${(props) =>
    props.$justDropped &&
    css`
      animation: ${cardDropAnimation} 250ms ease-out;
    `}

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;
