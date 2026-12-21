// ** opt. 2024-12-21 **

import { MultiSelect } from "react-multi-select-component";
import styled from "styled-components";

import useSettingsStore from "../../globalState/useSettingsStore";

import QuestionFrame, { plainText } from "./MobileSurveyQuestionFrame";
import useMobileSurveyAnswer from "./useMobileSurveyAnswer";
import { decodeChoice, questionKey, splitOptions, unanswered } from "../../utilities/surveyResultUtils";

export default function MobileSurveyDropdownElement({ opts, check }) {
  const overrideStrings = useSettingsStore((state) => state.langObj?.mobileSurveyDropdownStrings);
  const id = questionKey(opts);
  const options = splitOptions(opts.options).map((option, index) => ({ label: plainText(option), value: index + 1 }));
  const validate = (selected) =>
    Array.isArray(selected) &&
    selected.every((n) => Number.isInteger(n) && n >= 1 && n <= options.length) &&
    new Set(selected).size === selected.length;
  const serialize = (selected) => (selected.length ? selected.join(",") : unanswered(opts));
  const [selected, update, error, retry] = useMobileSurveyAnswer(
    opts,
    (result) => decodeChoice(result, options.length).selected,
    validate,
    serialize,
  );
  return (
    <QuestionFrame
      opts={opts}
      check={check}
      answered={selected.length > 0}
      error={error}
      retry={retry}
      titleId={id + "-label"}
    >
      <DropdownWrapper>
        <MultiSelect
          options={options}
          value={selected.map((n) => options[n - 1])}
          {...(overrideStrings && typeof overrideStrings === "object" && !Array.isArray(overrideStrings)
            ? { overrideStrings }
            : {})}
          labelledBy={id + "-label"}
          onChange={(items) => update(items.map((item) => item.value))}
        />
      </DropdownWrapper>
    </QuestionFrame>
  );
}
const DropdownWrapper = styled.div`
  font-size: 14px;
  min-width: 0;
  input {
    font-size: 16px;
  }
`;
