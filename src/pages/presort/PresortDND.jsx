// ** opt 2026-12-20 */

import React, { useMemo } from "react";
import {
  DragDropContext,
  Draggable,
  Droppable,
} from "@atlaskit/pragmatic-drag-and-drop-react-beautiful-dnd-migration";
import styled from "styled-components";
import ReactHtmlParser from "html-react-parser";
import decodeHTML from "../../utilities/decodeHTML";
import useSettingsStore from "../../globalState/useSettingsStore";
import usePresort from "./usePresort";
import PresortSaveNotice from "./PresortSaveNotice";
import EmojiN5 from "../../assets/emojiN5.svg?react";
import EmojiN4 from "../../assets/emojiN4.svg?react";
import EmojiN3 from "../../assets/emojiN3.svg?react";
import EmojiN2 from "../../assets/emojiN2.svg?react";
import EmojiN1 from "../../assets/emojiN1.svg?react";
import Emoji0 from "../../assets/emoji0.svg?react";
import Emoji1 from "../../assets/emoji1.svg?react";
import Emoji2 from "../../assets/emoji2.svg?react";
import Emoji3 from "../../assets/emoji3.svg?react";
import Emoji4 from "../../assets/emoji4.svg?react";
import Emoji5 from "../../assets/emoji5.svg?react";

const getLangObj = (state) => state.langObj;
const getConfigObj = (state) => state.configObj;
const getMapObj = (state) => state.mapObj;
function StatementText({ statement }) {
  return useMemo(
    () => ReactHtmlParser(`<div>${decodeHTML(statement)}</div>`),
    [statement],
  );
}

function PresortDND(props) {
  const langObj = useSettingsStore(getLangObj);
  const configObj = useSettingsStore(getConfigObj);
  const mapObj = useSettingsStore(getMapObj);
  const btnDisagreement =
    ReactHtmlParser(decodeHTML(langObj.presortDisagreement)) || "";
  const btnAgreement =
    ReactHtmlParser(decodeHTML(langObj.presortAgreement)) || "";
  const btnNeutral = ReactHtmlParser(decodeHTML(langObj.presortNeutral)) || "";
  const onPageInstructions =
    ReactHtmlParser(decodeHTML(langObj.presortOnPageInstructions)) || "";

  const emojiArray = [
    <EmojiN5 key="emojiN5" />,
    <EmojiN4 key="emojiN4" />,
    <EmojiN3 key="emojiN3" />,
    <EmojiN2 key="emojiN2" />,
    <EmojiN1 key="emojiN1" />,
    <Emoji0 key="emoji0" />,
    <Emoji1 key="emoji1" />,
    <Emoji2 key="emoji2" />,
    <Emoji3 key="emoji3" />,
    <Emoji4 key="emoji4" />,
    <Emoji5 key="emoji5" />,
  ];

  let displayEmoji = mapObj.useColLabelEmojiPresort?.[0];
  if (displayEmoji === false || displayEmoji === "false") {
    displayEmoji = false;
  } else {
    displayEmoji = true;
  }

  const cardFontSize = `${props.cardFontSize}px`;
  const defaultFontColor = configObj.defaultFontColor;
  const cardHeight = 180;
  const names = useMemo(
    () => ({
      cards: langObj.presortStatements,
      neg: langObj.presortDisagreement,
      neutral: langObj.presortNeutral,
      pos: langObj.presortAgreement,
    }),
    [langObj],
  );
  const presort = usePresort({
    base: props.columnStatements,
    listKey: "statementList",
    config: configObj,
    names,
  });
  const {
    columns,
    total: statementsLength,
    sorted: presortSortedStatementsNum,
    onDragStart,
    onDragEnd,
  } = presort;

  if (presort.needsRestart) return <PresortSaveNotice {...presort} />;

  // Helper function to get column background
  const getColumnBackground = (columnId, isDraggingOver) => {
    switch (columnId) {
      case "cards":
        return isDraggingOver ? "#e6f3ff" : "#f8fafc";
      case "neg":
        return isDraggingOver ? "#fef7f7" : "#fee2e2";
      case "neutral":
        return isDraggingOver ? "#fefdf8" : "#fef3c7";
      case "pos":
        return isDraggingOver ? "#f7fef7" : "#dcfce7";
      default:
        return "#ffffff";
    }
  };

  // TODO - move CSS from globalCSS file to styled components

  // RENDER COMPONENT
  return (
    <>
      <PresortSaveNotice {...presort} />
      <PresortGrid id="statementsGrid">
        <ImageEnlargeInstructionsDiv id="imageEnlargeInstructionsDiv">
          <div>{onPageInstructions}</div>
        </ImageEnlargeInstructionsDiv>
        <CompletionRatioDiv id="completionRatio">
          {presortSortedStatementsNum}/{statementsLength}
        </CompletionRatioDiv>
        <ColumnNamesNeg id="negColumnHeader">
          <div id="negHeader">
            {displayEmoji ? (
              <EmojiDiv>
                {emojiArray[+mapObj.presortEmojiNegativeIndex]}
              </EmojiDiv>
            ) : null}
            {btnDisagreement}
            {displayEmoji ? (
              <EmojiDiv>
                {emojiArray[+mapObj.presortEmojiNegativeIndex]}
              </EmojiDiv>
            ) : null}
          </div>
          <ButtonPressDiv>
            <div>{langObj["press1"]}</div>
          </ButtonPressDiv>
        </ColumnNamesNeg>
        <ColumnNamesNeu id="neutralColumnHeader">
          <div id="neuHeader">
            {displayEmoji ? (
              <EmojiDiv>
                {emojiArray[+mapObj.presortEmojiNeutralIndex]}
              </EmojiDiv>
            ) : null}
            {btnNeutral}
            {displayEmoji ? (
              <EmojiDiv>
                {emojiArray[+mapObj.presortEmojiNeutralIndex]}
              </EmojiDiv>
            ) : null}
          </div>
          <ButtonPressDiv>
            <div>{langObj["press2"]}</div>
          </ButtonPressDiv>
        </ColumnNamesNeu>
        <ColumnNamesPos id="posColumnHeader">
          <div id="posHeader">
            {displayEmoji ? (
              <EmojiDiv>
                {emojiArray[+mapObj.presortEmojiPositiveIndex]}
              </EmojiDiv>
            ) : null}
            {btnAgreement}
            {displayEmoji ? (
              <EmojiDiv>
                {emojiArray[+mapObj.presortEmojiPositiveIndex]}
              </EmojiDiv>
            ) : null}
          </div>
          <ButtonPressDiv>
            <div>{langObj["press3"]}</div>
          </ButtonPressDiv>
        </ColumnNamesPos>
        <DragDropContext onDragStart={onDragStart} onDragEnd={onDragEnd}>
          {Object.entries(columns).map(([columnId, column]) => {
            return (
              <AllColWrapper
                key={columnId}
                id={`${columnId}Div`}
                className={`${columnId}Div`}
              >
                <ThreeColCardWrapper>
                  <Droppable
                    droppableId={columnId}
                    isDropDisabled={!presort.ready || columnId === "cards"}
                    className={columnId}
                    key={columnId}
                  >
                    {(provided, snapshot) => {
                      return (
                        <DroppableZone
                          {...provided.droppableProps}
                          ref={provided.innerRef}
                          id={columnId}
                          className={columnId}
                          $columnType={columnId}
                          style={{
                            background: getColumnBackground(
                              columnId,
                              snapshot.isDraggingOver,
                            ),
                          }}
                        >
                          {column.items.map((item, index) => {
                            return (
                              <Draggable
                                key={item.id}
                                id={item.id}
                                draggableId={String(item.id)}
                                isDragDisabled={!presort.ready}
                                index={index}
                                className="dragObject"
                              >
                                {(provided, snapshot) => {
                                  return (
                                    <DroppableContainer
                                      ref={provided.innerRef}
                                      {...provided.draggableProps}
                                      {...provided.dragHandleProps}
                                      style={{
                                        userSelect: "none",
                                        padding: 6,
                                        margin: "0 0 8px 0",
                                        width: "100%",
                                        height: cardHeight,
                                        overflow: "hidden",
                                        fontSize: cardFontSize,
                                        filter: snapshot.isDragging
                                          ? "brightness(0.85)"
                                          : "brightness(1.00)",
                                        boxShadow: snapshot.isDragging
                                          ? "0 8px 16px rgba(0, 0, 0, 0.2)"
                                          : "0 2px 4px rgba(0, 0, 0, 0.1)",
                                        backgroundColor: item.backgroundColor,
                                        color: defaultFontColor,
                                        ...provided.draggableProps.style,
                                      }}
                                    >
                                      <StatementText
                                        statement={item.statement}
                                      />
                                    </DroppableContainer>
                                  );
                                }}
                              </Draggable>
                            );
                          })}
                          {provided.placeholder}
                        </DroppableZone>
                      );
                    }}
                  </Droppable>
                </ThreeColCardWrapper>
              </AllColWrapper>
            );
          })}
        </DragDropContext>
      </PresortGrid>
    </>
  );
}

export default PresortDND;

// Styled Components with enhanced backgrounds
const ColumnNamesNeg = styled.div`
  display: flex;
  flex-direction: column;
  grid-column-start: 2;
  grid-row-start: 2;
  justify-content: center;
  align-items: center;
  font-size: 20px;
  font-weight: bold;

  #negHeader {
    display: flex;
    gap: 10px;
    outline: 1px solid #fca5a5;
    justify-content: center;
    align-items: center;
    /* background: linear-gradient(135deg, #fecaca, #f87171); */
    background: #fee2e2;
    color: #7f1d1d;
    min-width: 60%;
    padding: 8px 12px;
    border-radius: 8px;
    box-shadow: 0 2px 4px rgba(239, 68, 68, 0.2);
  }
`;

const ColumnNamesNeu = styled.div`
  display: flex;
  flex-direction: column;

  align-self: center;
  grid-column-start: 3;
  grid-row-start: 2;
  justify-content: center;
  align-items: center;
  font-size: 20px;
  font-weight: bold;

  #neuHeader {
    display: flex;
    gap: 10px;
    justify-content: center;
    align-items: center;
    outline: 1px solid #fbbf24;
    /* background: linear-gradient(135deg, #fde68a, #fbbf24); */
    background: #fef3c7;
    color: #78350f;
    min-width: 60%;
    padding: 8px 12px;
    border-radius: 8px;
    box-shadow: 0 2px 4px rgba(245, 158, 11, 0.2);
  }
`;

const ColumnNamesPos = styled.div`
  display: flex;
  flex-direction: column;
  grid-column-start: 4;
  grid-row-start: 2;
  justify-content: center;
  align-items: center;
  font-size: 20px;
  font-weight: bold;

  #posHeader {
    display: flex;
    gap: 10px;
    justify-content: center;
    align-items: center;
    /* background: linear-gradient(135deg, #bbf7d0, #34d399); */
    background: #dcfce7;
    color: #064e3b;
    min-width: 60%;
    padding: 8px 12px;
    border-radius: 8px;
    outline: 1px solid #34d399;
    box-shadow: 0 2px 4px rgba(16, 185, 129, 0.2);
  }
`;

const PresortGrid = styled.div`
  padding-top: 0px;
  margin-top: 0px;
  margin-bottom: 55px;
  display: grid;
  min-height: calc(100vh - 100px);
  grid-template-rows: 30vh 85px 58vh;
  grid-template-columns: 0.25fr 1.5fr 1.5fr 1.5fr 0.25fr;
  row-gap: 3px;
  column-gap: 15px;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
`;

const DroppableZone = styled.div`
  padding: 12px;
  width: 100%;
  min-height: 400px;
  border-radius: 12px;
  transition:
    background-color 0.2s ease,
    box-shadow 0.2s ease;
  position: relative;

  ${(props) =>
    props.$columnType === "cards" &&
    `
    box-shadow: inset 0 0 20px rgba(59, 130, 246, 0.05);
  `}

  ${(props) =>
    props.$columnType === "neg" &&
    `
    box-shadow: inset 0 0 20px rgba(239, 68, 68, 0.05);
  `}
  
  ${(props) =>
    props.$columnType === "neutral" &&
    `
    box-shadow: inset 0 0 20px rgba(245, 158, 11, 0.05);
  `}
  
  ${(props) =>
    props.$columnType === "pos" &&
    `
    box-shadow: inset 0 0 20px rgba(16, 185, 129, 0.05);
  `}
`;

const DroppableContainer = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  border-radius: 8px;
  width: 27.8vw;
  border: 1px solid rgba(0, 0, 0, 0.1);
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  /* Explicit properties (rather than "all") so only the visual cues we
     actually change ease in/out; layout properties like width/height are
     left alone, and it's slightly cheaper for the browser to animate. */
  transition:
    box-shadow 0.2s ease,
    filter 0.2s ease,
    background-color 0.2s ease;

  &:hover {
    box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15);
    transform: translateY(-1px);
  }
`;

const ThreeColCardWrapper = styled.div`
  margin: 4px;
  img {
    max-width: 98%;
    max-height: 98%;
    padding: 0px;
  }
`;

const CompletionRatioDiv = styled.div`
  display: flex;
  justify-content: center;
  align-items: end;
  padding-bottom: 60px;
  font-size: 60px;
  font-weight: bold;
  padding-left: 3px;
  padding-right: 3px;
  background: linear-gradient(135deg, #3b82f6, #1d4ed8);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
`;

const ImageEnlargeInstructionsDiv = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  align-self: end;
  margin-bottom: 16px;
  font-size: 16px;
  padding: 10px;
  padding-bottom: 15px;
  width: 100%;
  /* height: 19.8vh; */
  height: 180px;
  /* background: linear-gradient(135deg, #f0f9ff, #e0f2fe); */
  border-radius: 12px;
  // border-left: 4px solid #0ea5e9;
  color: #0c4a6e;
  /* box-shadow: 0 2px 4px rgba(14, 165, 233, 0.1); */
`;

const AllColWrapper = styled.div`
  margin: 4px;
  display: flex;
  flex-direction: column;
  width: 100%;
`;

const ButtonPressDiv = styled.div`
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  margin-top: 10px;
  padding-top: 2px;
  background-color: #f2f2f2;
  border-radius: 5px;
  font-size: 12px;
  border: 1px solid darkgray;
  width: 150px;
  text-align: center;
  height: 20px;
`;

const EmojiDiv = styled.div`
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;

  svg {
    width: 100%;
    height: 100%;
  }
`;
