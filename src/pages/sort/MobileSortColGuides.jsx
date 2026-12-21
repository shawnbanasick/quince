// ** opt. 2024-12-21 **

import styled from "styled-components";

import useSettingsStore from "../../globalState/useSettingsStore";
import { useEmojiArrays } from "./mobileSortHooks/useEmojiArrays";
import { getColumnLabelOptions } from "./mobileSortUtils";

const getMapObj = (state) => state.mapObj;

const SortColGuides = () => {
  const mapObj = useSettingsStore(getMapObj);
  const { displayArray } = useEmojiArrays(mapObj);
  const { shouldDisplayNums, shouldDisplayText, shouldDisplayEmojis } = getColumnLabelOptions(mapObj);

  return (mapObj?.qSortHeaderNumbers ?? []).map((value, index) => (
    <ColorBarDiv key={`${value}-${index}`} $color={mapObj?.columnHeadersColorsArray?.[index]}>
      <ContentWrapper>
        {shouldDisplayEmojis && displayArray[index] && <EmojiDiv aria-hidden="true">{displayArray[index]}</EmojiDiv>}
        <TextDiv>
          {shouldDisplayNums && <HeaderNumber>{value}</HeaderNumber>}
          {shouldDisplayText && <HeaderText>{mapObj?.colTextLabelsArray?.[index]}</HeaderText>}
        </TextDiv>
        {shouldDisplayEmojis && displayArray[index] && <EmojiDiv aria-hidden="true">{displayArray[index]}</EmojiDiv>}
      </ContentWrapper>
    </ColorBarDiv>
  ));
};

export default SortColGuides;

const ColorBarDiv = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-evenly;
  padding-right: 4px;
  padding-left: 4px;
  background-color: ${(props) => props.$color};
  width: 200px;
  max-width: 100%;
  box-sizing: border-box;
  border-right: 1px solid lightgray;
  border-left: 1px solid lightgray;
  min-height: 28px;
  border-bottom: 1.5px solid black;
`;

const ContentWrapper = styled.div`
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
  gap: 10px;
  padding-right: 2px;
  padding-left: 2px;
`;

const HeaderNumber = styled.span`
  font-weight: bold;
  font-size: 16px;
  line-height: 1;
`;

const EmojiDiv = styled.div`
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  svg {
    width: 100%;
    height: 100%;
  }
`;

const HeaderText = styled.div`
  display: flex;
  padding-top: 2px;
  justify-content: center;
  flex-wrap: wrap;
  text-align: center;
  font-size: clamp(12px, 2.5vw, 16px);
  line-height: 1.2;
  overflow-wrap: anywhere;
`;

const TextDiv = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  flex-wrap: wrap;
  flex: 1;
  min-width: 0;
`;
