import QuestionFrame, { Input, TextArea, plainText } from "./SurveyQuestionFrame";
import useSurveyAnswer from "./useSurveyAnswer";
import sanitizeString from "../sanitizeString";
import { hasResult, isTrue, questionKey, readJSON, textLimits, filterText, textResult } from "../surveyResultUtils";

export default function SurveyTextField({ opts, desktop = false, check, multiline = false }) {
  const id = questionKey(opts);
  const limits = textLimits(opts, multiline);
  const { restricted, maxLength } = limits;
  const filter = (text) => filterText(text, limits);
  const serialize = (text) => textResult(opts, text, limits, sanitizeString);
  const restore = (result) => {
    const legacy = readJSON(id, null, (value) => typeof value === "string");
    if (legacy !== null && serialize(legacy) === result) return filter(legacy);
    return hasResult(result) && typeof result === "string" ? filter(result) : "";
  };
  const [text, update, error, retry] = useSurveyAnswer(opts, restore,
    (value) => typeof value === "string" && value === filter(value), serialize);
  const Field = multiline ? TextArea : Input;
  return (
    <QuestionFrame desktop={desktop} opts={opts} check={check} answered={hasResult(serialize(text))}
      error={error} retry={retry} titleId={id + "-label"}>
      <Field $desktop={desktop} id={id + "-input"} aria-labelledby={id + "-label"} aria-required={isTrue(opts.required)}
        value={text} placeholder={plainText(opts.placeholder)}
        {...(!multiline ? { type: "text", inputMode: restricted ? "numeric" : undefined, maxLength } : {})}
        onChange={(event) => update(filter(event.target.value))} />
    </QuestionFrame>
  );
}
