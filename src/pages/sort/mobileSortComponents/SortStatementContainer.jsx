// ** opt. 2024-12-21 **

import { useCallback, useEffect, useRef } from "react";
import styled from "styled-components";

import SortColumn from "./SortColumn";
import { positiveSize } from "../mobileSortUtils";

const SortStatementsContainer = ({
  partitionArray,
  characteristicsArray,
  mobileColHeaders,
  columnColors,
  totalItems,
  isUnforcedSorting,
  mobileSortFontSize,
  mobileSortViewSize,
  persistedMobileSortFontSize,
  persistedMobileSortViewSize,
  onCardSelected,
  onClickUp,
  onClickDown,
  onScroll,
}) => {
  const scrollRef = useRef(null);
  const contentRef = useRef(null);
  const fontSize = positiveSize(persistedMobileSortFontSize, positiveSize(mobileSortFontSize, 2.5));
  const viewSize = positiveSize(persistedMobileSortViewSize, positiveSize(mobileSortViewSize, 65));

  const checkScroll = useCallback(() => {
    if (scrollRef.current) onScroll?.(scrollRef.current);
  }, [onScroll]);

  useEffect(() => {
    checkScroll();
    // Observe both the viewport and content, including wrapping text and
    // columns becoming empty after an unforced move.
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(checkScroll) : null;
    if (scrollRef.current) observer?.observe(scrollRef.current);
    if (contentRef.current) observer?.observe(contentRef.current);
    window.addEventListener("resize", checkScroll);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", checkScroll);
    };
  }, [checkScroll]);

  useEffect(() => {
    checkScroll();
  }, [checkScroll, partitionArray, fontSize, viewSize]);

  let externalIndex = 0;
  const columnCount = partitionArray.length;

  return (
    <Container ref={scrollRef} onScroll={checkScroll} $viewSize={viewSize}>
      <Content ref={contentRef}>
        {partitionArray.map((subArray, columnIndex) => {
          const items = subArray.map((item, itemIndex) => {
            const index = externalIndex++;
            return {
              ...item,
              externalIndex: index,
              characteristics: characteristicsArray[index],
              canMoveUp: isUnforcedSorting ? itemIndex > 0 || columnIndex > 0 : index > 0,
              canMoveDown: isUnforcedSorting
                ? itemIndex < subArray.length - 1 || columnIndex < columnCount - 1
                : index < totalItems - 1,
            };
          });

          return (
            <SortColumn
              key={columnIndex}
              items={items}
              header={mobileColHeaders[columnIndex]}
              color={columnColors[columnIndex]}
              fontSize={fontSize}
              onCardSelected={onCardSelected}
              onClickUp={onClickUp}
              onClickDown={onClickDown}
            />
          );
        })}
      </Content>
    </Container>
  );
};

export default SortStatementsContainer;

const Container = styled.div`
  width: 96vw;
  height: ${({ $viewSize }) => `${$viewSize}vh`};
  height: ${({ $viewSize }) => `${$viewSize}dvh`};
  min-height: 0;
  margin: 10px 0 20px;
  border-radius: 3px;
  text-align: center;
  overflow-x: hidden;
  overflow-y: auto;
`;

const Content = styled.div`
  display: flex;
  flex-direction: column;
  gap: 15px;
  align-items: stretch;
  width: 100%;
  box-sizing: border-box;
`;
