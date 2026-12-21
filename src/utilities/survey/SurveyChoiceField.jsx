import styled from "styled-components";
import QuestionFrame, { ChoicePanel, Input, renderHTML, plainText } from "./SurveyQuestionFrame";
import useSurveyAnswer from "./useSurveyAnswer";
import sanitizeString from "../sanitizeString";
import { decodeChoice, isTrue, questionKey, splitOptions, choiceResult, toggleChoice } from "../surveyResultUtils";

export default function SurveyChoiceField({ opts, desktop = false, check, multiple = false }) {
  const options = splitOptions(opts.options);
  const id = questionKey(opts);
  const hasOther = isTrue(opts.other) && options.length > 0;
  const count = options.length;
  const validate = (draft) => draft != null && Array.isArray(draft.selected) &&
    draft.selected.every((n) => Number.isInteger(n) && n >= 1 && n <= count) &&
    new Set(draft.selected).size === draft.selected.length &&
    (multiple || draft.selected.length <= 1) && typeof draft.other === "string";
  const restore = (result) => {
    const draft = decodeChoice(result, count);
    return validate(draft) ? draft : { selected: [], other: "" };
  };
  const serialize = (draft) => choiceResult(opts, draft, count, multiple, sanitizeString);
  const [draft, update, error, retry] = useSurveyAnswer(opts, restore, validate, serialize);
  const otherEnabled = hasOther && draft.selected.includes(count);
  const changeChoice = (position) => update((prev) => ({
    ...prev,
    selected: toggleChoice(prev.selected, position, multiple),
  }));
  return (
    <QuestionFrame desktop={desktop} opts={opts} check={check} answered={draft.selected.length > 0}
      error={error} retry={retry} titleId={id + "-label"}>
      <ChoicePanel $desktop={desktop} role={multiple ? "group" : "radiogroup"} aria-labelledby={id + "-label"} aria-required={!multiple && isTrue(opts.required) ? true : undefined}>
        {options.map((option, index) => {
          const n = index + 1;
          return (
            <Option $desktop={desktop} key={n} htmlFor={id + "-option-" + n}>
              <input id={id + "-option-" + n} name={id + "-choices"} type={multiple ? "checkbox" : "radio"}
                value={n} checked={draft.selected.includes(n)} onChange={() => changeChoice(n)} />
              <span>{renderHTML(option)}</span>
            </Option>
          );
        })}
        {hasOther && <Input $desktop={desktop} id={id + "-other"} aria-label={plainText(options[count - 1])}
          disabled={!otherEnabled} value={draft.other}
          onChange={(event) => { const other = event.target.value; update((prev) => ({ ...prev, other })); }} />}
      </ChoicePanel>
    </QuestionFrame>
  );
}
const Option = styled.label`
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: ${({ $desktop }) => $desktop ? "32px" : "36px"};
  cursor: pointer;
  input { flex-shrink: 0; width: 20px; height: 20px; }
`;
