// ** opt 2026-12-20 */

import { useCallback, useEffect, useRef, useState } from "react";
import useStore from "../../globalState/useStore";
import useSettingsStore from "../../globalState/useSettingsStore";
import calcThinDisplayControllerArray from "./calcThinDisplayControllerArray";
import {
  initialColumns,
  makeIdentity,
  restoreColumns,
  moveStatement,
  countSorted,
  buildColumnStatements,
  buildPresortResults,
  prepareSortData,
  writePresortStorage,
} from "./presortModel";

const OWNER_KEY = "presortColumnsOwner";
const readJSON = (key) => JSON.parse(localStorage.getItem(key));
const anyPresortModalOpen = () => {
  const state = useStore.getState();
  return (
    state.triggerPresortModal ||
    state.triggerPresortFinishedModal ||
    state.triggerPresortPreventNavModal
  );
};

function initialize(base, listKey, config, names) {
  const items = base?.[listKey];
  const fresh = initialColumns(Array.isArray(items) ? items : [], names);
  let sessionId = null;
  try {
    sessionId = localStorage.getItem("sessionId");
    if (!Array.isArray(items) || items.length === 0)
      throw new Error("The study has no presort statements.");
    const identity = makeIdentity(sessionId, listKey, items);
    // Verify unique, valid IDs even for an entirely new presort.
    buildColumnStatements(base, listKey, fresh, config);
    const raw = localStorage.getItem("columns");
    const owner = raw === null ? null : readJSON(OWNER_KEY);
    let columns = fresh;
    if (raw !== null) {
      if (owner === null || owner === identity) {
        // Legacy progress can be migrated only when every card matches the study.
        columns = restoreColumns(
          JSON.parse(raw),
          items,
          config,
          listKey,
          names,
        );
      } else if (JSON.parse(owner)[0] === sessionId) {
        throw new Error(
          "The study content changed during this presort session.",
        );
      }
      // A different session owns these columns: never restore them.
    }
    return { columns, identity, sessionId, error: null };
  } catch (error) {
    console.error("Unable to restore presort:", error);
    return { columns: fresh, identity: null, sessionId, error };
  }
}

export default function usePresort({
  base,
  listKey,
  config,
  names,
  imageModalOpen = false,
}) {
  // Capture the original, immutable study input once per mounted survey.
  const [original] = useState(
    () => base ?? useSettingsStore.getState().columnStatements,
  );
  const [initial] = useState(() =>
    initialize(original, listKey, config, names),
  );
  const [columns, setColumns] = useState(initial.columns);
  const latest = useRef(initial.columns);
  const identityRef = useRef({
    identity: initial.identity,
    sessionId: initial.sessionId,
  });
  const [error, setError] = useState(
    initial.error
      ? "Saved presort data could not be restored. Restart only if you want to discard it."
      : "",
  );
  const [needsRestart, setNeedsRestart] = useState(Boolean(initial.error));
  const [ready, setReady] = useState(false);
  const readyRef = useRef(false);
  const dragActive = useRef(false);
  const initialized = useRef(false);
  const total = original?.[listKey]?.length ?? 0;

  const commit = useCallback(
    (next, notify = false) => {
      const { identity, sessionId } = identityRef.current;
      if (!identity || localStorage.getItem("sessionId") !== sessionId) {
        throw new Error(
          "Presort session changed. Reload the survey before continuing.",
        );
      }
      const columnStatements = buildColumnStatements(
        original,
        listKey,
        next,
        config,
      );
      const sorted = countSorted(next);
      const complete =
        total > 0 && sorted === total && next.cards.items.length === 0;
      const store = useStore.getState();
      const results = { ...store.results, ...buildPresortResults(next) };
      const entries = {
        columns: next,
        columnStatements,
        resultsPresort: results,
        presortSortedCards: sorted,
        // Keep any prior completion data from leaking into an incomplete presort.
        newCols: columnStatements,
        posSorted: [],
        negSorted: [],
        thinDisplayControllerArray: [],
      };
      let sortData;
      if (complete) {
        sortData = prepareSortData(
          columnStatements,
          listKey,
          config,
          readJSON("sortRightArrays"),
          readJSON("sortLeftArrays"),
          calcThinDisplayControllerArray,
        );
        Object.assign(entries, sortData);
      }
      // Keep the legacy keys for downstream stages, with an independent session-owner guard.
      // Owner is stored as a JSON string, read back below with JSON.parse.
      entries[OWNER_KEY] = identity;
      writePresortStorage(localStorage, entries);

      // Update both stores only after all calculations and persistence succeed.
      useSettingsStore.setState({ columnStatements });
      useStore.setState({
        results,
        presortFinished: complete,
        presortSortedStatementsNumInitial: sorted,
        posSorted: sortData?.posSorted ?? [],
        negSorted: sortData?.negSorted ?? [],
        ...(notify && complete ? { triggerPresortFinishedModal: true } : {}),
        ...(!complete ? { triggerPresortFinishedModal: false } : {}),
      });
      store.setProgressScoreAdditional(
        total ? Math.round((sorted / total) * 30) : 0,
      );
      latest.current = next;
      setColumns(next);
      setError("");
      readyRef.current = true;
      setReady(true);
    },
    [original, listKey, config, total],
  );

  const synchronize = useCallback(() => {
    try {
      commit(latest.current);
    } catch (cause) {
      console.error("Unable to initialize presort:", cause);
      readyRef.current = false;
      setReady(false);
      useStore.setState({
        presortFinished: false,
        triggerPresortFinishedModal: false,
      });
      setError(
        "Unable to save or prepare your presort. Please retry before continuing.",
      );
    }
  }, [commit]);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    if (initial.error) {
      useStore.setState({
        presortFinished: false,
        triggerPresortFinishedModal: false,
      });
      return;
    }
    synchronize();
  }, [initial, synchronize]);

  const restart = useCallback(() => {
    try {
      const items = original?.[listKey];
      if (!Array.isArray(items) || !items.length)
        throw new Error("No presort statements.");
      const fresh = initialColumns(items, names);
      buildColumnStatements(original, listKey, fresh, config);
      const sessionId = localStorage.getItem("sessionId");
      if (sessionId !== identityRef.current.sessionId)
        throw new Error("Presort session changed; reload the survey.");
      identityRef.current = {
        sessionId,
        identity: makeIdentity(sessionId, listKey, items),
      };
      latest.current = fresh;
      setNeedsRestart(false);
      synchronize();
    } catch (cause) {
      console.error("Unable to restart presort:", cause);
      setError(
        "Unable to restart the presort. Please contact the study administrator.",
      );
    }
  }, [original, listKey, names, config, synchronize]);

  const onDragStart = useCallback(() => {
    dragActive.current = true;
  }, []);
  const onDragEnd = useCallback(
    (result) => {
      dragActive.current = false;
      if (!readyRef.current || imageModalOpen || anyPresortModalOpen()) return;
      const previous = latest.current;
      const next = moveStatement(previous, result, config);
      if (next === previous) return;
      try {
        commit(
          next,
          previous.cards.items.length > 0 && next.cards.items.length === 0,
        );
      } catch (cause) {
        console.error("Unable to save presort move:", cause);
        setError(
          "The card could not be moved or saved. Please try the move again.",
        );
      }
    },
    [commit, config, imageModalOpen],
  );

  useEffect(() => {
    const handler = (event) => {
      if (
        !readyRef.current ||
        dragActive.current ||
        imageModalOpen ||
        anyPresortModalOpen() ||
        event.defaultPrevented ||
        event.ctrlKey ||
        event.altKey ||
        event.metaKey ||
        event.shiftKey
      )
        return;
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.closest("input, textarea, select, [role='textbox']") ||
          target.isContentEditable)
      )
        return;
      const dest = { 1: "neg", 2: "neutral", 3: "pos" }[event.key];
      const card = latest.current.cards.items[0];
      if (!dest || !card) return;
      onDragEnd({
        draggableId: card.id,
        reason: "DROP",
        source: { droppableId: "cards", index: 0 },
        destination: { droppableId: dest, index: 0 },
      });
    };
    window.addEventListener("keyup", handler);
    return () => window.removeEventListener("keyup", handler);
  }, [onDragEnd, imageModalOpen]);

  return {
    columns,
    total,
    sorted: countSorted(columns),
    onDragStart,
    onDragEnd,
    error,
    needsRestart,
    ready,
    retry: needsRestart ? restart : synchronize,
  };
}
