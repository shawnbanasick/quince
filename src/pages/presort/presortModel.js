// Pure presort calculations shared by the text and image interfaces.
export const COLUMN_IDS = ["cards", "neg", "neutral", "pos"];
export const CATEGORIES = COLUMN_IDS.slice(1);

export function itemContent(item, listKey) {
  return listKey === "imagesList"
    ? [item.element?.props?.src, item.element?.props?.alt]
    : item.statement;
}

export function makeIdentity(sessionId, listKey, items) {
  // Order is intentionally ignored: a reload may shuffle the initial list.
  return JSON.stringify([sessionId, listKey, items.map(item =>
    [String(item.id), item.statementNum, itemContent(item, listKey)]
  ).sort((a, b) => a[0].localeCompare(b[0]))]);
}

export function initialColumns(items, names = {}) {
  return Object.fromEntries(COLUMN_IDS.map(id => [
    id, { id, name: names[id] ?? id, items: id === "cards" ? items.map(item => ({ ...item })) : [] }
  ]));
}

function itemMap(items) {
  if (!Array.isArray(items) || items.some(item => !item || item.id == null || String(item.id) === "")) {
    throw new Error("Invalid presort statement list.");
  }
  const byId = new Map(items.map(item => [String(item.id), item]));
  if (byId.size !== items.length) throw new Error("Duplicate statement IDs.");
  return byId;
}

export function validateColumns(columns, items) {
  const byId = itemMap(items);
  if (!columns || Object.keys(columns).length !== COLUMN_IDS.length) return false;
  const seen = new Set();
  for (const id of COLUMN_IDS) {
    const column = columns[id];
    if (!column || column.id !== id || !Array.isArray(column.items)) return false;
    for (const item of column.items) {
      if (!item || item.id == null) return false;
      const key = String(item.id);
      if (!byId.has(key) || seen.has(key)) return false;
      seen.add(key);
    }
  }
  return seen.size === byId.size;
}

export function restoreColumns(saved, items, config, listKey, names) {
  if (!validateColumns(saved, items)) throw new Error("Saved presort does not match the current statement list.");
  const byId = itemMap(items);
  const columns = initialColumns([], names);
  for (const id of COLUMN_IDS) {
    columns[id].items = saved[id].items.map(savedItem => {
      const item = byId.get(String(savedItem.id));
      // Restore only placement/order, not stale metadata or serialized React nodes.
      if (JSON.stringify(itemContent(savedItem, listKey)) !== JSON.stringify(itemContent(item, listKey)) ||
          String(savedItem.statementNum) !== String(item.statementNum)) {
        throw new Error("Saved presort content does not match the current study.");
      }
      return { ...item, ...(id === "cards" ? {} : metadata(id, config)) };
    });
  }
  return columns;
}

export function metadata(id, config) {
  const reverse = config.sortDirection === "negative";
  const values = {
    neg: ["isNegativeStatement", "pinkSortCard", config.pinkCardColor, reverse ? 111 : 333, -2],
    neutral: ["isUncertainStatement", "yellowSortCard", config.yellowCardColor, 222, 0],
    pos: ["isPositiveStatement", "greenSortCard", config.greenCardColor, reverse ? 333 : 111, 2],
  };
  if (!CATEGORIES.includes(id)) return {};
  const [divColor, cardColor, backgroundColor, sortValue, psValue] = values[id];
  return { divColor, cardColor, backgroundColor, sortValue, psValue,
    pinkChecked: id === "neg", yellowChecked: id === "neutral", greenChecked: id === "pos" };
}

export function moveStatement(columns, result, config) {
  const { source, destination, draggableId, reason } = result ?? {};
  if (reason === "CANCEL" || !source || !destination ||
      !COLUMN_IDS.includes(source.droppableId) || !CATEGORIES.includes(destination.droppableId)) return columns;
  const sourceId = source.droppableId, destId = destination.droppableId;
  const from = columns[sourceId]?.items, to = columns[destId]?.items;
  if (!Array.isArray(from) || !Array.isArray(to) ||
      !Number.isInteger(source.index) || source.index < 0 || source.index >= from.length ||
      !Number.isInteger(destination.index) || destination.index < 0 ||
      destination.index > to.length - (sourceId === destId ? 1 : 0) ||
      draggableId == null || String(from[source.index].id) !== String(draggableId)) return columns;
  if (sourceId === destId && source.index === destination.index) return columns;
  const sourceItems = [...from];
  const [removed] = sourceItems.splice(source.index, 1);
  if (sourceId === destId) {
    sourceItems.splice(destination.index, 0, removed);
    return { ...columns, [sourceId]: { ...columns[sourceId], items: sourceItems } };
  }
  const destItems = [...to];
  destItems.splice(destination.index, 0, { ...removed, ...metadata(destId, config) });
  return { ...columns,
    [sourceId]: { ...columns[sourceId], items: sourceItems },
    [destId]: { ...columns[destId], items: destItems },
  };
}

export function countSorted(columns) {
  return CATEGORIES.reduce((sum, id) => sum + columns[id].items.length, 0);
}

export function buildPresortResults(columns) {
  const nums = id => columns[id].items.map(item => item.statementNum + ",").join("");
  return {
    npos: columns.pos.items.length, posStateNums: nums("pos"),
    nneu: columns.neutral.items.length, neuStateNums: nums("neutral"),
    nneg: columns.neg.items.length, negStateNums: nums("neg"),
  };
}

export function buildColumnStatements(base, listKey, columns, config) {
  const items = base[listKey];
  if (!validateColumns(columns, items)) throw new Error("Presort contains missing or duplicate statements.");
  const categoryById = new Map(COLUMN_IDS.flatMap(id =>
    columns[id].items.map(item => [String(item.id), id])
  ));
  const list = items.map((item, index) => ({
    ...item, ...metadata(categoryById.get(String(item.id)), config), listIndex: index + 1,
  }));
  return { ...base, [listKey]: list };
}

export function prepareSortData(columnStatements, listKey, config, right, left, calculate) {
  const list = columnStatements[listKey].map(item => ({
    ...item, selected: false, selectedPos: false, selectedNeg: false,
  }));
  const posSorted = list.filter(item => item.sortValue === metadata("pos", config).sortValue);
  const negSorted = list.filter(item => item.sortValue === metadata("neg", config).sortValue);
  const validSide = side => Array.isArray(side) && side.every(row =>
    row == null || (Array.isArray(row) && row.length >= 2 &&
      row[0] != null && row[1] != null && row[1] !== "" &&
      Number.isInteger(Number(row[1])) && Number(row[1]) >= 0)
  );
  if (!validSide(right) || !validSide(left)) throw new Error("Invalid thinning column configuration.");
  const thinDisplayControllerArray = calculate(posSorted.length, negSorted.length, right, left);
  if (!Array.isArray(thinDisplayControllerArray)) throw new Error("Unable to prepare thinning data.");
  return { newCols: { ...columnStatements, [listKey]: list }, posSorted, negSorted, thinDisplayControllerArray };
}

// Serialize everything before writing; roll back already-written keys on failure.
// localStorage is not transactional; a rollback can itself fail.
export function writePresortStorage(storage, entries) {
  const replacer = (_key, value) => {
    // Image cards can hold genuine React elements. Preserve the serializable
    // type/key/props contract used downstream, never the circular React owner.
    if (value && typeof value === "object" && typeof value.$$typeof === "symbol" && value.props) {
      return { type: typeof value.type === "string" ? value.type : undefined, key: value.key, props: value.props };
    }
    return value;
  };
  const serialized = Object.entries(entries).map(([key, value]) => [key, JSON.stringify(value, replacer)]);
  const previous = serialized.map(([key]) => [key, storage.getItem(key)]);
  let written = 0;
  try {
    for (const [key, value] of serialized) {
      storage.setItem(key, value);
      written++;
    }
  } catch (error) {
    for (let i = written - 1; i >= 0; i--) {
      const [key, old] = previous[i];
      try {
        if (old === null) storage.removeItem(key);
        else storage.setItem(key, old);
      } catch (rollbackError) {
        console.error("Presort storage rollback failed:", key, rollbackError);
      }
    }
    throw error;
  }
}
