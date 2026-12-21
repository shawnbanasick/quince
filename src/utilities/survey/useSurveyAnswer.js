import { useRef, useState } from "react";
import { getPendingSurveyAnswer, restoreSurveyDraft, saveSurveyAnswer } from "../surveyResultUtils";

// Keep a draft for restoration (including incomplete ratings and raw Other text).
// Each change synchronously saves the draft and the legacy export value.
export default function useSurveyAnswer(opts, restore, validate, serialize) {
  const [value, setValue] = useState(() => restoreSurveyDraft(opts, restore, validate, serialize));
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
