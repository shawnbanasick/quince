// Keep the original positional arguments for other potential callers.
// Explicit width and minimum height keep empty columns visible and droppable.
const getListStyle = (
  isDraggingOver,
  props,
  forcedSorts = props.forcedSorts,
  columnWidth = props.columnWidth,
  columnColor = props.columnColor,
) => {
  const isUnderMaxCards =
    forcedSorts !== true ||
    (props.columnStatementsArray?.length ?? 0) <= props.maxCards;
  const minHeight = Math.max(
    (Number(props.minHeight) || 0) - 12,
    (Number(props.cardHeight) || 0) + 8,
  );

  return {
    background: isDraggingOver
      ? "lightblue"
      : isUnderMaxCards
        ? columnColor
        : "#F4BB44",
    width: columnWidth,
    minWidth: columnWidth,
    maxWidth: columnWidth,
    minHeight,
    boxSizing: "border-box",
    flexShrink: 0,
    marginTop: 0,
    marginRight: 0,
    marginBottom: 0,
    paddingBottom: 0,
    borderRadius: "2px",
    borderTop: "0px solid lightgray",
    borderRight: isUnderMaxCards ? "1px solid lightgray" : "3px dashed black",
    borderLeft: isUnderMaxCards ? "1px solid lightgray" : "3px dashed black",
    borderBottom: isUnderMaxCards ? "1px solid whitesmoke" : "3px dashed black",
    transition: "background-color 150ms ease",
  };
};

export default getListStyle;
