// ** opt. 2024-12-21 **

import { useRef, useState } from "react";

import {
  DRAFT_PREFIX,
  getPendingSurveyAnswer,
  getSurveyResults,
  questionKey,
  readJSON,
  saveSurveyAnswer,
} from "../../utilities/surveyResultUtils";

// Keep a draft for restoration (including incomplete ratings and raw Other text).
// Each change synchronously saves the draft and the legacy export value.
export default function useMobileSurveyAnswer(opts, restore, validate, serialize) {
  const [value, setValue] = useState(() => {
    const pending = getPendingSurveyAnswer(opts);
    if (pending && validate(pending.draft)) return pending.draft;
    const result = getSurveyResults()?.[questionKey(opts)];
    const saved = readJSON(DRAFT_PREFIX + questionKey(opts), null, validate);
    // Prefer the saved draft only if its exported value agrees with the aggregate.
    // This prevents an outdated mobile draft overriding changes made elsewhere.
    if (saved !== null && serialize(saved) === result) return saved;
    return restore(result);
  });
  const latest = useRef(value);
  const [error, setError] = useState(() => Boolean(getPendingSurveyAnswer(opts)));
  function update(next) {
    const resolved = typeof next === "function" ? next(latest.current) : next;
    latest.current = resolved;
    setValue(resolved);
    setError(!saveSurveyAnswer(opts, resolved, serialize(resolved)));
  }
  return [value, update, error, () => update(latest.current)];
}
