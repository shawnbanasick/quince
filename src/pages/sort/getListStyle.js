//** getListStyle.js - Returns the style for a sort column based on its state opt 2026-12-19*/
const getListStyle = (
  isDraggingOver,
  props,
  forcedSorts,
  columnWidth,
  columnColor,
) => {
  // forcedSorts is "warnOverloadedColumn" in configObj
  let isUnderMaxCards;
  if (forcedSorts === true) {
    isUnderMaxCards = props.columnStatementsArray.length <= props.maxCards;
  } else {
    isUnderMaxCards = true;
  }

  return {
    background: isDraggingOver
      ? "lightblue"
      : isUnderMaxCards
        ? columnColor
        : "#F4BB44",
    minWidth: columnWidth,
    maxWidth: columnWidth,

    minHeight: Math.max(props.minHeight - 12, +props.cardHeight + 8),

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
