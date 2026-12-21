import styled from "styled-components";
import QuestionFrame, { ChoicePanel, renderHTML, plainText } from "./SurveyQuestionFrame";
import useSurveyAnswer from "./useSurveyAnswer";
import { decodeChoice, questionKey, splitScale, unanswered } from "../surveyResultUtils";

export default function SurveyLikertField({ opts, desktop = false, check }) {
  const scale = splitScale(opts.scale);
  const id = questionKey(opts);
  const validate = (n) => n === 0 || (Number.isInteger(n) && n >= 1 && n <= scale.length);
  const serialize = (n) => n || unanswered(opts);
  const [selected, update, error, retry] = useSurveyAnswer(opts,
    (result) => decodeChoice(result, scale.length).selected[0] || 0, validate, serialize);
  return (
    <QuestionFrame desktop={desktop} opts={opts} check={check} answered={selected > 0}
      error={error} retry={retry} titleId={id + "-label"}>
      <ChoicePanel $desktop={desktop} role="radiogroup" aria-required={opts.required === true || opts.required === "true"} aria-labelledby={id + "-label"}>
        <Scale $desktop={desktop} $n={Math.max(1, scale.length)}>
          {scale.map((label, index) => (
            <Option $desktop={desktop} key={index} htmlFor={id + "-scale-" + index}>
              <span>{renderHTML(label)}</span>
              <input id={id + "-scale-" + index} name={id + "-scale"} type="radio" value={index + 1}
                aria-label={plainText(label) || String(index + 1)}
                checked={selected === index + 1} onChange={() => update(index + 1)} />
            </Option>
          ))}
        </Scale>
      </ChoicePanel>
    </QuestionFrame>
  );
}
const Scale = styled.div`
  display: grid;
  grid-template-columns: repeat(${({ $n }) => $n}, minmax(${({ $desktop }) => $desktop ? "54px" : "36px"}, 1fr));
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
  font-size: ${({ $desktop }) => $desktop ? "16px" : "12px"};
  padding: 4px 0;
  min-height: 44px;
  cursor: pointer;
  input { width: 20px; height: 20px; }
`;
