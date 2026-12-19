// Pure helpers shared by the desktop sorting grid.

export const getColumnOverloadState = (
  columnLengths,
  qSortPattern,
  qSortHeaderNumbers,
) => ({
  overloadedColumns: columnLengths.flatMap((length, index) =>
    Number(length) > Number(qSortPattern[index])
      ? [qSortHeaderNumbers[index]]
      : [],
  ),
  numSortedStatements: columnLengths.reduce(
    (sum, length) => sum + Number(length),
    0,
  ),
});

export const moveCard = (
  columnStatements,
  source,
  destination,
  draggableId,
) => {
  if (!source || !destination ||
      source.droppableId === destination.droppableId) {
    return columnStatements;
  }

  const getList = (id) => id === "statements"
    ? columnStatements.statementList
    : columnStatements.vCols[id];

  const sourceList = getList(source.droppableId);
  const destinationList = getList(destination.droppableId);

  if (!Array.isArray(sourceList) || !Array.isArray(destinationList) ||
      !Number.isInteger(source.index) ||
      !Number.isInteger(destination.index) ||
      source.index < 0 ||
      source.index >= sourceList.length ||
      destination.index < 0 ||
      destination.index > destinationList.length) {
    return columnStatements;
  }

  // Use the card ID as the authoritative identity. The presort pool may
  // be visually arranged by CSS order rather than array order.
  const sourceIndex = sourceList[source.index]?.id === draggableId
    ? source.index
    : sourceList.findIndex((card) => card.id === draggableId);

  if (sourceIndex < 0 ||
      destinationList.some((card) => card.id === draggableId)) {
    return columnStatements;
  }

  const nextSource = [...sourceList];
  const nextDestination = [...destinationList];
  const [removed] = nextSource.splice(sourceIndex, 1);
  nextDestination.splice(destination.index, 0, removed);

  const nextColumns = {
    ...columnStatements,
    vCols: { ...columnStatements.vCols },
  };

  const updateList = (id, list) => {
    if (id === "statements") {
      nextColumns.statementList = list;
    } else {
      nextColumns.vCols[id] = list;
    }
  };

  updateList(source.droppableId, nextSource);
  updateList(destination.droppableId, nextDestination);
  return nextColumns;
};

// Reorder a column without mutating the input or unrelated column arrays.
export const reorderColumn = (columnId, startIndex, endIndex, columnStatements) => {
  // The presort pool is arranged with the CSS order property.
  if (columnId === "statements") return columnStatements;

  const list = columnStatements.vCols[columnId];
  if (
    !Array.isArray(list) ||
    !Number.isInteger(startIndex) ||
    !Number.isInteger(endIndex) ||
    startIndex < 0 ||
    startIndex >= list.length ||
    endIndex < 0 ||
    endIndex >= list.length ||
    startIndex === endIndex
  ) {
    return columnStatements;
  }

  const reordered = [...list];
  const [removed] = reordered.splice(startIndex, 1);
  reordered.splice(endIndex, 0, removed);

  return {
    ...columnStatements,
    vCols: {
      ...columnStatements.vCols,
      [columnId]: reordered,
    },
  };
};

