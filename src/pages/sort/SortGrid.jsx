//** SortGrid.jsx - main sorting grid for Q-Sort. opt dec 19 2026 */

import { useEffect, useMemo, useRef, useState } from "react";
import { DragDropContext } from "@atlaskit/pragmatic-drag-and-drop-react-beautiful-dnd-migration";
import { moveCard, reorderColumn } from "./sortGridHelpers";
import SortColumn from "./SortColumn";
import calculateSortState from "./calculateSortState";
import useSettingsStore from "../../globalState/useSettingsStore";
import useStore from "../../globalState/useStore";
import useLocalStorage from "../../utilities/useLocalStorage";

/* eslint react/prop-types: 0 */

const getConfigObj = (state) => state.configObj;
const getMapObj = (state) => state.mapObj;
const getStatementsObj = (state) => state.statementsObj;

const EMPTY_CARDS = [];

const isCardList = (value) =>
  Array.isArray(value) &&
  value.every((card) => card && typeof card.id === "string");

const isColumnState = (value) =>
  value !== null &&
  typeof value === "object" &&
  isCardList(value.statementList) &&
  value.vCols !== null &&
  typeof value.vCols === "object" &&
  !Array.isArray(value.vCols) &&
  Object.values(value.vCols).every(isCardList);

// An omitted empty column is safe to reconstruct from the prescribed headers.
const ensureColumns = (value, headers) => {
  const missing = headers.filter(
    (header) => !Array.isArray(value.vCols[`column${header}`]),
  );
  if (!missing.length) return value;
  const vCols = { ...value.vCols };
  missing.forEach((header) => {
    vCols[`column${header}`] = [];
  });
  return { ...value, vCols };
};

const readPresortColumns = (headers) => {
  try {
    const parsed = JSON.parse(localStorage.getItem("columnStatements"));
    if (isColumnState(parsed)) return ensureColumns(parsed, headers);
  } catch (error) {
    console.error("Unable to read presort columns:", error);
  }

  // Preserve the correct object shape even if the presort data is missing.
  // A blank inventory cannot be marked complete by calculateSortState.
  return ensureColumns({ statementList: [], vCols: {} }, headers);
};

const validInventory = (columns, total) => {
  if (!Number.isInteger(total) || total <= 0) return false;
  const ids = [
    ...columns.statementList,
    ...Object.values(columns.vCols).flat(),
  ].map((card) => card?.id);
  const expected = new Set(
    Array.from({ length: total }, (_, index) => `s${index + 1}`),
  );
  return (
    ids.length === total &&
    ids.every((id) => expected.delete(id)) &&
    expected.size === 0
  );
};

const SortGrid = (props) => {
  const configObj = useSettingsStore(getConfigObj);
  const mapObj = useSettingsStore(getMapObj);
  const statementsObj = useSettingsStore(getStatementsObj);

  const {
    greenCardColor,
    yellowCardColor,
    pinkCardColor,
    warnOverloadedColumn,
  } = configObj;
  const {
    qSortHeaders,
    qSortHeaderNumbers,
    columnColorsArray,
    columnHeadersColorsArray,
    qSortPattern,
  } = mapObj;

  const { cardHeight, cardFontSize, fontColor, columnWidth } = props;
  const totalStatements = Number(statementsObj.totalStatements);

  const [lastDroppedCard, setLastDroppedCard] = useState(null);
  const [storedColumns, setColumnStatements] = useLocalStorage(
    "sortColumns",
    () => readPresortColumns(qSortHeaders),
    isColumnState,
  );

  const columnStatements = useMemo(
    () => ensureColumns(storedColumns, qSortHeaders),
    [storedColumns, qSortHeaders],
  );

  // Restore derived state once on mount, also clearing stale completion flags
  // if an invalid saved inventory is encountered.
  // Never open a completion modal merely because the page was reloaded.
  const restored = useRef(false);
  useEffect(() => {
    if (restored.current) return;
    restored.current = true;
    if (!validInventory(columnStatements, totalStatements)) {
      console.warn("SortGrid: missing or invalid saved statement inventory.");
    }
    const nextSortState = calculateSortState(
      columnStatements,
      mapObj,
      totalStatements,
      configObj,
      useStore.getState().results,
    );
    try {
      nextSortState.sortFinishedModalHasBeenShown =
        nextSortState.isSortingFinished &&
        localStorage.getItem("hasShownSortFinModal") === "true";
    } catch (error) {
      console.error("Unable to read sorting modal preference:", error);
    }
    useStore.setState(nextSortState);
  }, [columnStatements, qSortHeaders, totalStatements, mapObj, configObj]);

  const onDragEnd = (result) => {
    try {
      const { source, destination, draggableId } = result;
      if (!source || !destination || result.reason === "CANCEL") return;

      const sameColumn = source.droppableId === destination.droppableId;
      if (sameColumn && source.index === destination.index) return;

      const allowed = new Set([
        "statements",
        ...qSortHeaders.map((header) => `column${header}`),
      ]);
      if (
        !allowed.has(source.droppableId) ||
        !allowed.has(destination.droppableId)
      )
        return;

      if (
        sameColumn &&
        source.droppableId !== "statements" &&
        columnStatements.vCols[source.droppableId]?.[source.index]?.id !==
          draggableId
      ) {
        console.error(
          "SortGrid: reorder source does not match the dragged card.",
          result,
        );
        return;
      }

      const nextColumns = sameColumn
        ? reorderColumn(
            source.droppableId,
            source.index,
            destination.index,
            columnStatements,
          )
        : moveCard(columnStatements, source, destination, draggableId);

      if (nextColumns === columnStatements) return;

      // Derive everything before committing either the columns or results.
      const nextSortState = calculateSortState(
        nextColumns,
        mapObj,
        totalStatements,
        configObj,
        useStore.getState().results,
      );

      // Preserve the legacy result field used by other application components.
      if (!sameColumn) {
        const getList = (id) =>
          id === "statements"
            ? nextColumns.statementList
            : nextColumns.vCols[id];

        nextSortState.result = {
          [source.droppableId]: [...getList(source.droppableId)],
          [destination.droppableId]: [...getList(destination.droppableId)],
        };
      }

      // Continue the existing behavior: the finished modal appears when
      // every card is placed, even if a forced distribution needs correction.
      // Storage errors should not prevent an otherwise valid move.
      let hasShown = useStore.getState().sortFinishedModalHasBeenShown === true;
      try {
        const saved = localStorage.getItem("hasShownSortFinModal");
        if (saved !== null) hasShown = saved === "true";
      } catch (error) {
        console.error("Unable to read sorting modal preference:", error);
      }

      nextSortState.sortFinishedModalHasBeenShown =
        nextSortState.isSortingFinished;
      if (nextSortState.isSortingFinished && !hasShown) {
        nextSortState.triggerSortingFinishedModal = true;
      } else if (!nextSortState.isSortingFinished) {
        nextSortState.triggerSortingFinishedModal = false;
      }

      setColumnStatements(nextColumns);
      useStore.setState(nextSortState);
      setLastDroppedCard(draggableId);

      try {
        localStorage.setItem(
          "hasShownSortFinModal",
          String(nextSortState.isSortingFinished),
        );
      } catch (error) {
        console.error("Unable to save sorting modal preference:", error);
      }
    } catch (error) {
      console.error("SortGrid drag operation failed:", { error, result });
    }
  };

  const columns = qSortHeaders.map((header, index) => {
    const columnId = `column${header}`;
    return (
      <SortColumn
        key={columnId}
        minHeight={qSortPattern[index] * (Number(cardHeight) + 8)}
        maxCards={qSortPattern[index]}
        columnId={columnId}
        columnStatementsArray={columnStatements.vCols[columnId] ?? EMPTY_CARDS}
        forcedSorts={warnOverloadedColumn}
        columnWidth={columnWidth}
        cardHeight={Number(cardHeight)}
        sortValue={qSortHeaderNumbers[index]}
        columnColor={columnColorsArray[index]}
        cardFontSize={cardFontSize}
        qSortHeaderNumber={qSortHeaderNumbers[index]}
        columnHeadersColor={columnHeadersColorsArray[index]}
        greenCardColor={greenCardColor}
        yellowCardColor={yellowCardColor}
        pinkCardColor={pinkCardColor}
        fontColor={fontColor}
        lastDroppedCard={
          lastDroppedCard &&
          columnStatements.vCols[columnId]?.some(
            (card) => card.id === lastDroppedCard,
          )
            ? lastDroppedCard
            : null
        }
      />
    );
  });

  return (
    <DragDropContext
      onDragStart={() => setLastDroppedCard(null)}
      onDragEnd={onDragEnd}
    >
      <div className="rootDiv">{columns}</div>
    </DragDropContext>
  );
};

export default SortGrid;

/* DO NOT DELETE - important
"columnColorsArray": [
      "#ffb2b2"
      "#ffbfbf",
      "#ffcbcb",
      "#ffd8d8",
      "#ffe5e5",
      "#f5f5f5",
      "#d6f5d6",
      "#c1f0c1",
      "#adebad",
      "#98E698",
      "#84e184"
    ],
*/
