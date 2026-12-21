// ** opt. 2024-12-21 **

import styled from "styled-components";

export default function MobileInstructions({ agree, part1, part3, agreeLeastText }) {
  return (
    <InstructionsText>
      {agree === true ? (
        <>
          {part1} {part3}
        </>
      ) : (
        agreeLeastText
      )}
    </InstructionsText>
  );
}

const InstructionsText = styled.div`
  font-size: clamp(14px, 4vw, 22px);
  font-weight: normal;
  text-align: center;
  padding: 10px;
  color: black;
  border-radius: 5px;
  outline: 0.5px solid #d3d3d3;
`;
