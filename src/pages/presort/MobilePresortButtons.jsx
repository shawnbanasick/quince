// ** opt 2024-06-19 */

import styled from "styled-components";
import MobileValueButton from "./MobileValueButton";
import mobileCardColor from "./mobileCardColor";
import EmojiN5 from "../../assets/emojiN5.svg?react";
import EmojiN4 from "../../assets/emojiN4.svg?react";
import EmojiN3 from "../../assets/emojiN3.svg?react";
import EmojiN2 from "../../assets/emojiN2.svg?react";
import EmojiN1 from "../../assets/emojiN1.svg?react";
import Emoji0 from "../../assets/emoji0.svg?react";
import Emoji1 from "../../assets/emoji1.svg?react";
import Emoji2 from "../../assets/emoji2.svg?react";
import Emoji3 from "../../assets/emoji3.svg?react";
import Emoji4 from "../../assets/emoji4.svg?react";
import Emoji5 from "../../assets/emoji5.svg?react";

const emojis = [
  EmojiN5,
  EmojiN4,
  EmojiN3,
  EmojiN2,
  EmojiN1,
  Emoji0,
  Emoji1,
  Emoji2,
  Emoji3,
  Emoji4,
  Emoji5,
];
const options = [
  { value: -2, key: "neg", symbol: "−", field: "presortEmojiNegativeIndex" },
  { value: 0, key: "neu", symbol: "?", field: "presortEmojiNeutralIndex" },
  { value: 2, key: "pos", symbol: "+", field: "presortEmojiPositiveIndex" },
];
const scalar = (value) => (Array.isArray(value) ? value[0] : value);

const MobilePresortButtons = ({
  mapObj,
  onAssign,
  selected,
  disabled,
  labels = [],
  redo = false,
}) => {
  const emojiSetting = scalar(mapObj?.useColLabelEmojiPresort);
  const useEmoji = emojiSetting === true || emojiSetting === "true";
  return (
    <Row>
      {options.map(({ value, key, symbol, field }, index) => {
        const rawIndex = scalar(mapObj?.[field]);
        const Emoji =
          rawIndex != null && rawIndex !== ""
            ? emojis[Number(rawIndex)]
            : undefined;
        return (
          <PresortValueButton
            key={value}
            color={mobileCardColor(value, mapObj)}
            value={value}
            disabled={disabled}
            onClick={() => onAssign(value)}
            aria-label={
              labels[index] || ["Negative", "Neutral", "Positive"][index]
            }
            aria-pressed={redo ? selected === value : undefined}
            data-testid={
              redo
                ? `redo-value-button-${key}`
                : `value-button-${key}${useEmoji ? 1 : 2}`
            }
          >
            {useEmoji && Emoji ? (
              <EmojiBox>
                <Emoji aria-hidden="true" />
              </EmojiBox>
            ) : (
              symbol
            )}
            {redo && selected === value && (
              <Selection aria-hidden="true">✓</Selection>
            )}
          </PresortValueButton>
        );
      })}
    </Row>
  );
};

export default MobilePresortButtons;
const Row = styled.div`
  display: flex;
  gap: 4px;
  width: 85vw;
  max-width: 100%;
  margin: 5px auto 20px;
  flex-shrink: 0;
`;
const EmojiBox = styled.span`
  display: flex;
  width: 24px;
  height: 24px;
  svg {
    width: 100%;
    height: 100%;
  }
`;
const PresortValueButton = styled(MobileValueButton)`
  position: relative;
`;
const Selection = styled.span`
  position: absolute;
  top: 4px;
  right: 6px;
  font-size: 14px;
  line-height: 1;
  pointer-events: none;
`;
