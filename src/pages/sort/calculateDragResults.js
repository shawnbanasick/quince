//** Calculates the result of a drag operation in the main sorting grid. (not for images)  opt 2026-12-19*/

const parseColumnValue = (droppableId) => {
  // "column3" -> 3, "columnN4" -> -4
  const match = /^column(N?)(\d+)$/i.exec(droppableId);
  if (!match) return NaN;
  const value = parseInt(match[2], 10);
  return match[1] ? -value : value;
};

const calculateDragResults = (
  outcome,
  totalStatements,
  results,
  sortFinishedModalHasBeenShown,
  sortGridResults,
) => {
  const unchanged = {
    isSortingFinished: false,
    results,
    sortFinishedModalHasBeenShown,
    triggerSortingFinishedModal: false,
    sortGridResults,
  };

  if (!outcome?.destination) return unchanged;

  const sortValue = parseColumnValue(outcome.destination.droppableId);
  if (Number.isNaN(sortValue)) {
    console.error("Unrecognised droppableId:", outcome.destination.droppableId);
    return unchanged;
  }

  // copy instead of mutating the input
  const newSortGridResults = {
    ...sortGridResults,
    [outcome.draggableId]: sortValue,
  };

  let isSortingFinished = false;
  let triggerSortingFinishedModal = false;
  let newResults = results;
  let modalShown = sortFinishedModalHasBeenShown;

  if (Object.keys(newSortGridResults).length === totalStatements) {
    const values = [];
    for (let i = 1; i <= totalStatements; i++) {
      values.push(newSortGridResults[`s${i}`]);
    }

    if (values.every((v) => Number.isFinite(v))) {
      isSortingFinished = true;
      newResults = { ...results, sort: values.join("|") };

      if (!sortFinishedModalHasBeenShown) {
        modalShown = true;
        triggerSortingFinishedModal = true;
      }
    }
  }

  return {
    isSortingFinished,
    results: newResults,
    sortFinishedModalHasBeenShown: modalShown,
    triggerSortingFinishedModal,
    sortGridResults: newSortGridResults,
  };
};

export default calculateDragResults;
