// ** opt. 2024-12-21 **

import styled from "styled-components";

import QuestionFrame, { ChoicePanel, Input, renderHTML, plainText } from "./MobileSurveyQuestionFrame";
import useMobileSurveyAnswer from "./useMobileSurveyAnswer";

import sanitizeString from "../../utilities/sanitizeString";
import { decodeChoice, isTrue, questionKey, splitOptions, unanswered } from "../../utilities/surveyResultUtils";

export default function MobileSurveyChoiceField({ opts, check, multiple = false }) {
  const options = splitOptions(opts.options);
  const id = questionKey(opts);
  const hasOther = isTrue(opts.other) && options.length > 0;
  const count = options.length;
  const validate = (draft) =>
    draft != null &&
    Array.isArray(draft.selected) &&
    draft.selected.every((n) => Number.isInteger(n) && n >= 1 && n <= count) &&
    new Set(draft.selected).size === draft.selected.length &&
    (multiple || draft.selected.length <= 1) &&
    typeof draft.other === "string";
  const restore = (result) => {
    const draft = decodeChoice(result, count);
    return validate(draft) ? draft : { selected: [], other: "" };
  };
  const serialize = ({ selected, other }) => {
    if (selected.length === 0) return unanswered(opts);
    const selection = selected.join(",");
    if (hasOther && selected.includes(count)) {
      const cleaned = other.trim() ? sanitizeString(other.trim()) : "";
      return `${selection}-${cleaned || "no input"}`;
    }
    return multiple ? selection : selected[0];
  };
  const [draft, update, error, retry] = useMobileSurveyAnswer(opts, restore, validate, serialize);
  const otherEnabled = hasOther && draft.selected.includes(count);
  const changeChoice = (position) =>
    update((prev) => ({
      ...prev,
      selected: multiple
        ? prev.selected.includes(position)
          ? prev.selected.filter((n) => n !== position)
          : [...prev.selected, position].sort((a, b) => a - b)
        : [position],
    }));
  return (
    <QuestionFrame
      opts={opts}
      check={check}
      answered={draft.selected.length > 0}
      error={error}
      retry={retry}
      titleId={id + "-label"}
    >
      <ChoicePanel role={multiple ? "group" : "radiogroup"} aria-labelledby={id + "-label"}>
        {options.map((option, index) => {
          const n = index + 1;
          return (
            <Option key={n} htmlFor={id + "-option-" + n}>
              <input
                id={id + "-option-" + n}
                name={id + "-choices"}
                type={multiple ? "checkbox" : "radio"}
                value={n}
                checked={draft.selected.includes(n)}
                onChange={() => changeChoice(n)}
              />
              <span>{renderHTML(option)}</span>
            </Option>
          );
        })}
        {hasOther && (
          <Input
            id={id + "-other"}
            aria-label={plainText(options[count - 1])}
            disabled={!otherEnabled}
            value={draft.other}
            onChange={(event) => {
              const other = event.target.value;
              update((prev) => ({ ...prev, other }));
            }}
          />
        )}
      </ChoicePanel>
    </QuestionFrame>
  );
}
const Option = styled.label`
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 36px;
  cursor: pointer;
  input {
    flex-shrink: 0;
    width: 20px;
    height: 20px;
  }
`;
