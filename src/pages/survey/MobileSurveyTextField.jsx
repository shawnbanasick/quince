// ** opt. 2024-12-21 **

import QuestionFrame, { Input, TextArea, plainText } from "./MobileSurveyQuestionFrame";
import useMobileSurveyAnswer from "./useMobileSurveyAnswer";
import sanitizeString from "../../utilities/sanitizeString";
import { hasResult, isTrue, questionKey, unanswered, readJSON } from "../../utilities/surveyResultUtils";

export default function MobileSurveyTextField({ opts, check, multiline = false }) {
  const id = questionKey(opts);
  const restricted = !multiline && isTrue(opts.restricted);
  const maxLength =
    !multiline &&
    isTrue(opts.limited) &&
    opts.limitLength !== "" &&
    opts.limitLength != null &&
    Number.isInteger(Number(opts.limitLength)) &&
    Number(opts.limitLength) >= 0
      ? Number(opts.limitLength)
      : undefined;
  const filter = (text) => {
    const filtered = restricted ? text.replace(/\D/g, "") : text;
    return maxLength === undefined ? filtered : filtered.slice(0, maxLength);
  };
  const serialize = (text) => {
    const filtered = filter(text);
    const sanitized = filtered.trim() ? sanitizeString(filtered) : "";
    return typeof sanitized === "string" && sanitized.trim() ? sanitized : unanswered(opts);
  };
  const restore = (result) => {
    const legacy = readJSON(id, null, (value) => typeof value === "string");
    if (legacy !== null && serialize(legacy) === result) return filter(legacy);
    return hasResult(result) && typeof result === "string" ? filter(result) : "";
  };
  const [text, update, error, retry] = useMobileSurveyAnswer(
    opts,
    restore,
    (value) => typeof value === "string" && value === filter(value),
    serialize,
  );
  const Field = multiline ? TextArea : Input;
  return (
    <QuestionFrame
      opts={opts}
      check={check}
      answered={hasResult(serialize(text))}
      error={error}
      retry={retry}
      titleId={id + "-label"}
    >
      <Field
        id={id + "-input"}
        aria-labelledby={id + "-label"}
        aria-required={isTrue(opts.required)}
        value={text}
        placeholder={plainText(opts.placeholder)}
        {...(!multiline ? { type: "text", inputMode: restricted ? "numeric" : undefined, maxLength } : {})}
        onChange={(event) => update(filter(event.target.value))}
      />
    </QuestionFrame>
  );
}
