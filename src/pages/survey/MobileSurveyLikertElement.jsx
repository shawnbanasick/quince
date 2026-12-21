// ** opt. 2024-12-21 **

import styled from "styled-components";

import useMobileSurveyAnswer from "./useMobileSurveyAnswer";
import QuestionFrame, { ChoicePanel, renderHTML, plainText } from "./MobileSurveyQuestionFrame";
import { decodeChoice, questionKey, splitScale, unanswered } from "../../utilities/surveyResultUtils";

export default function MobileSurveyLikertElement({ opts, check }) {
  const scale = splitScale(opts.scale);
  const id = questionKey(opts);
  const validate = (n) => n === 0 || (Number.isInteger(n) && n >= 1 && n <= scale.length);
  const serialize = (n) => n || unanswered(opts);
  const [selected, update, error, retry] = useMobileSurveyAnswer(
    opts,
    (result) => decodeChoice(result, scale.length).selected[0] || 0,
    validate,
    serialize,
  );
  return (
    <QuestionFrame
      opts={opts}
      check={check}
      answered={selected > 0}
      error={error}
      retry={retry}
      titleId={id + "-label"}
    >
      <ChoicePanel role="radiogroup" aria-labelledby={id + "-label"}>
        <Scale $n={Math.max(1, scale.length)}>
          {scale.map((label, index) => (
            <Option key={index} htmlFor={id + "-scale-" + index}>
              <span>{renderHTML(label)}</span>
              <input
                id={id + "-scale-" + index}
                name={id + "-scale"}
                type="radio"
                value={index + 1}
                aria-label={plainText(label) || String(index + 1)}
                checked={selected === index + 1}
                onChange={() => update(index + 1)}
              />
            </Option>
          ))}
        </Scale>
      </ChoicePanel>
    </QuestionFrame>
  );
}
const Scale = styled.div`
  display: grid;
  grid-template-columns: repeat(${({ $n }) => $n}, minmax(36px, 1fr));
  overflow-x: auto;
  gap: 2px;
`;
const Option = styled.label`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  text-align: center;
  gap: 4px;
  font-size: 12px;
  padding: 4px 0;
  min-height: 44px;
  cursor: pointer;
  input {
    width: 20px;
    height: 20px;
  }
`;
