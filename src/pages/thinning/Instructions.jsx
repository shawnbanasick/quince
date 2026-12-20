// ** opt 2026-12-20 */

import styled from "styled-components";
import useSettingsStore from "../../globalState/useSettingsStore";
import parseTranslation from "./parseTranslation";

export default function Instructions({
  part1,
  part2,
  part3,
  maxNum,
  selectedNum,
}) {
  const lang = useSettingsStore((state) => state.langObj);
  return (
    <InstructionsText>
      <TextSection>
        {part1}
        {part2}
        {part3}
      </TextSection>
      <CountBox role="status" aria-live="polite">
        <RequiredStatementsText $maxNum={maxNum} $selectedNum={selectedNum}>
          {parseTranslation(lang?.numStatementsToSelect)}: {maxNum}
        </RequiredStatementsText>
        <CurrentlySelectedText $maxNum={maxNum} $selectedNum={selectedNum}>
          {parseTranslation(lang?.currentlySelectedNumber)}: {selectedNum}
        </CurrentlySelectedText>
      </CountBox>
    </InstructionsText>
  );
}

const InstructionsText = styled.div`
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 70rem;
  align-items: center;
  text-align: center;
  color: black;
  font-size: clamp(1rem, 1.35vw, 2rem);
`;
const TextSection = styled.div`
  display: flex;
  flex-direction: column;
  width: 100%;
  overflow-wrap: anywhere;
  gap: 30px;
  align-items: center;
`;
const CountBox = styled.div`
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 48rem;
  margin-top: 30px;
  font-style: italic;
  font-size: clamp(1rem, 1.35vw, 2rem);
`;
const RequiredStatementsText = styled.span`
  background-color: ${({ $selectedNum, $maxNum }) =>
    $selectedNum === $maxNum ? "white" : "rgb(249, 249, 0)"};
  padding: 5px;
  border-radius: 5px 5px 0 0;
`;
const CurrentlySelectedText = styled.span`
  background-color: ${({ $selectedNum, $maxNum }) =>
    $selectedNum === $maxNum
      ? "white"
      : $selectedNum > $maxNum
        ? "#ff8080"
        : "rgb(249, 249, 0)"};
  padding: 5px;
  border-radius: 0 0 5px 5px;
`;
