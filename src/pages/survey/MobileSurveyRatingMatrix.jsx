// ** opt. 2024-12-21 **

import styled from "styled-components";

import useMobileSurveyAnswer from "./useMobileSurveyAnswer";
import QuestionFrame, { ChoicePanel, plainText, renderHTML } from "./MobileSurveyQuestionFrame";
import { decodeRating, ratingResult, ratingRows, questionKey, splitScale } from "../../utilities/surveyResultUtils";

export default function MobileSurveyRatingMatrix({ opts, check, scaleSize }) {
  const rows = ratingRows(opts);
  const id = questionKey(opts);
  const scaleLabels = splitScale(opts.scale);
  const labels = Array.from({ length: scaleSize }, (_, index) =>
    scaleSize === 2 ? (scaleLabels[index] ?? String(index + 1)) : String(index + 1),
  );
  const validate = (value) =>
    Array.isArray(value) &&
    value.length === rows.length &&
    value.every((n) => n === null || (Number.isInteger(n) && n >= 1 && n <= scaleSize));
  const [values, update, error, retry] = useMobileSurveyAnswer(
    opts,
    (result) => decodeRating(opts, result),
    validate,
    (draft) => ratingResult(opts, draft),
  );
  return (
    <QuestionFrame
      opts={opts}
      check={check}
      answered={values.length > 0 && values.every((v) => v !== null)}
      error={error}
      retry={retry}
      titleId={id + "-label"}
    >
      <ChoicePanel>
        <Matrix $size={scaleSize}>
          <Header aria-hidden="true">
            <span />
            <Scale $size={scaleSize}>
              {labels.map((label, i) => (
                <span key={i}>{renderHTML(label)}</span>
              ))}
            </Scale>
          </Header>
          {rows.map((row, index) => (
            <Row key={index} $odd={index % 2 === 1} role="radiogroup" aria-labelledby={id + "-row-" + index}>
              <RowLabel id={id + "-row-" + index}>{renderHTML(row) || String(index + 1)}</RowLabel>
              <Scale $size={scaleSize}>
                {labels.map((label, col) => (
                  <Target key={col} htmlFor={id + "-row-" + index + "-col-" + col}>
                    <input
                      id={id + "-row-" + index + "-col-" + col}
                      type="radio"
                      name={id + "-row-group-" + index}
                      value={col + 1}
                      aria-label={plainText(label) || String(col + 1)}
                      checked={values[index] === col + 1}
                      onChange={() => update((previous) => previous.map((v, i) => (i === index ? col + 1 : v)))}
                    />
                  </Target>
                ))}
              </Scale>
            </Row>
          ))}
        </Matrix>
      </ChoicePanel>
    </QuestionFrame>
  );
}
const Matrix = styled.div`
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
  --matrix-columns: minmax(0, 1fr) minmax(${({ $size }) => $size * 28}px, ${({ $size }) => $size * 40}px);
  @media (max-width: 480px) {
    --matrix-columns: ${({ $size }) =>
      $size >= 7 ? "minmax(0, 1fr)" : `minmax(0, 1fr) minmax(${$size * 28}px, ${$size * 36}px)`};
  }
`;
const Header = styled.div`
  display: grid;
  grid-template-columns: var(--matrix-columns);
  align-items: end;
  font-size: 12px;
  text-align: center;
`;
const Row = styled.div`
  display: grid;
  grid-template-columns: var(--matrix-columns);
  align-items: center;
  min-height: 42px;
  background: ${({ $odd }) => ($odd ? "white" : "#ececec")};
`;
const RowLabel = styled.span`
  font-size: 12px;
  padding: 5px;
  overflow-wrap: anywhere;
`;
const Scale = styled.div`
  display: grid;
  grid-template-columns: repeat(${({ $size }) => $size}, minmax(0, 1fr));
  align-items: center;
  justify-items: stretch;
  text-align: center;
  span {
    overflow-wrap: anywhere;
  }
`;
const Target = styled.label`
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 40px;
  min-width: 0;
  cursor: pointer;
  input {
    width: 18px;
    max-width: 90%;
    height: 18px;
    margin: 0;
  }
`;
