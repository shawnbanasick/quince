// ** opt. 2024-12-21 **

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import useStore from "../../../globalState/useStore";

import useLocalStorage from "../../../utilities/useLocalStorage";
import ColumnHeader from "../mobileSortComponents/ColumnHeader";
import {
  configBoolean,
  getColumnLabelOptions,
  readStoredJSON,
  writeStoredJSON,
  validPattern,
  moveStatement,
  swapPositions,
  numericValue,
} from "../mobileSortUtils";

const getSetTriggerMobileSortSwapModal = (state) => state.setTriggerMobileSortSwapModal;
const getTriggerMobileSortSwapModal = (state) => state.triggerMobileSortSwapModal;

export const useSortLogic = (mapObj, displayArray, configObj) => {
  const setTriggerMobileSortSwapModal = useStore(getSetTriggerMobileSortSwapModal);
  const triggerMobileSortSwapModal = useStore(getTriggerMobileSortSwapModal);
  const isUnforcedSorting = configBoolean(configObj?.allowUnforcedSorts, false);

  // Copy before reversing. Never change the shared map configuration.
  const columns = useMemo(
    () =>
      (mapObj?.qSortHeaderNumbers ?? [])
        .map((value, index) => ({
          value: Number(value) > 0 ? `+${Number(value)}` : String(value),
          rawValue: value,
          color: mapObj?.columnHeadersColorsArray?.[index],
          header: mapObj?.colTextLabelsArray?.[index],
          emoji: displayArray[index],
        }))
        .reverse(),
    [mapObj, displayArray],
  );

  const defaultPattern = useMemo(() => [...(mapObj?.qSortPattern ?? [])].reverse().map(numericValue), [mapObj]);
  const initialSort = useMemo(() => {
    const saved = readStoredJSON("m_FinalThinCols", []);
    return Array.isArray(saved) ? saved : [];
  }, []);
  const [storedSort, setSortArray1] = useLocalStorage("m_SortArray1", initialSort);
  const [unforcedPattern, setUnforcedPattern] = useLocalStorage("m_UnforcedPattern", defaultPattern);
  const rawSort = Array.isArray(storedSort) ? storedSort : initialSort;
  const sortingPattern = useMemo(() => {
    if (!isUnforcedSorting) return defaultPattern;
    // Missing/unreadable saved values can fall back to the original pattern.
    // Do not silently reinterpret a structurally invalid saved array.
    return Array.isArray(unforcedPattern) ? unforcedPattern.map(numericValue) : defaultPattern;
  }, [isUnforcedSorting, unforcedPattern, defaultPattern]);

  const hasValidSort =
    rawSort.length > 0 &&
    validPattern(sortingPattern, columns.length, rawSort.length) &&
    columns.every((column) => Number.isFinite(numericValue(column.rawValue))) &&
    new Set(columns.map((column) => numericValue(column.rawValue))).size === columns.length &&
    rawSort.every((item) => item && item.id != null) &&
    new Set(rawSort.map((item) => item?.id)).size === rawSort.length;

  // Selection belongs to the UI, not to the persisted research data.
  const [targetArray, setTargetArray] = useState([]);
  const selectionRef = useRef([]);
  const updateSelection = useCallback((next) => {
    selectionRef.current = next;
    setTargetArray(next);
  }, []);
  const clearSelected = useCallback(() => {
    updateSelection([]);
  }, [updateSelection]);

  // External modal dismissal must release the selection lock too.
  const previousOpen = useRef(false);
  useEffect(() => {
    if (previousOpen.current && !triggerMobileSortSwapModal) clearSelected();
    previousOpen.current = triggerMobileSortSwapModal;
  }, [triggerMobileSortSwapModal, clearSelected]);

  const sortArray1 = useMemo(() => {
    const selectedIds = new Set(targetArray.map((card) => card.id));
    return rawSort.map((item) => (item ? { ...item, selected: selectedIds.has(item.id) } : item));
  }, [rawSort, targetArray]);

  const partitionArray = useMemo(() => {
    if (!hasValidSort) return [];
    let offset = 0;
    return sortingPattern.map((length) => {
      const items = sortArray1.slice(offset, offset + length);
      offset += length;
      return items;
    });
  }, [hasValidSort, sortingPattern, sortArray1]);

  const characteristicsArray = useMemo(() => {
    if (!hasValidSort) return [];
    return sortingPattern.flatMap((length, index) =>
      Array.from({ length }, () => ({
        color: columns[index].color,
        value: columns[index].value,
        header: columns[index].header,
      })),
    );
  }, [hasValidSort, sortingPattern, columns]);

  // Persist only the derived values, outside render. Keep the existing key.
  useEffect(() => {
    writeStoredJSON("m_SortCharacteristicsArray", characteristicsArray);
  }, [characteristicsArray]);

  const mobileColHeaders = useMemo(() => {
    const visibility = getColumnLabelOptions(mapObj);
    return columns.map((column, index) => (
      <ColumnHeader
        key={`${column.rawValue}-${index}`}
        color={column.color}
        {...visibility}
        emoji={column.emoji}
        value={column.rawValue}
        textHeader={column.header}
      />
    ));
  }, [columns, mapObj]);

  // SortItem passes explicit data, never DOM event targets or dataset strings.
  const handleCardSelected = (card) => {
    if (
      !hasValidSort ||
      triggerMobileSortSwapModal ||
      selectionRef.current.length >= 2 ||
      !card ||
      !Number.isInteger(card.index) ||
      rawSort[card.index]?.id !== card.id
    )
      return;

    const previous = selectionRef.current;
    if (previous.some((selected) => selected.id === card.id)) {
      updateSelection([]);
      return;
    }
    const next = [...previous, card];
    updateSelection(next);
    if (next.length === 2) setTriggerMobileSortSwapModal(true);
  };

  const handleStatementSwap = (index0, index1) => {
    if (!hasValidSort || selectionRef.current.length !== 2) return false;
    const first = selectionRef.current.find((card) => card.index === index0);
    const second = selectionRef.current.find((card) => card.index === index1);
    if (!first || !second || rawSort[index0]?.id !== first.id || rawSort[index1]?.id !== second.id) return false;
    const next = swapPositions(rawSort, index0, index1);
    if (!next) return false;
    setSortArray1(next);
    return true;
  };

  const move = (id, direction) => {
    if (!hasValidSort || triggerMobileSortSwapModal || selectionRef.current.length === 2) return;
    const result = moveStatement(rawSort, sortingPattern, id, direction, isUnforcedSorting);
    if (!result) return;
    // A move invalidates positional selections. Prevent stale swap previews.
    clearSelected();
    if (result.items !== rawSort) setSortArray1(result.items);
    if (result.pattern !== sortingPattern) setUnforcedPattern(result.pattern);
  };

  return {
    sortArray1,
    targetArray,
    partitionArray,
    characteristicsArray,
    mobileColHeaders,
    columnColors: columns.map((column) => column.color),
    hasValidSort,
    isUnforcedSorting,
    handleCardSelected,
    handleStatementSwap,
    clearSelected,
    handleOnClickUp: (id) => move(id, -1),
    handleOnClickDown: (id) => move(id, 1),
  };
};
