// ** opt. 2024-12-21 **

import styled from "styled-components";

import DebouncedTextarea from "./DebouncedTextArea";
import { draftKey } from "./mobilePostsortState";

export default function MobilePostsortCard({
  card,
  emoji,
  display,
  value,
  required,
  highlight,
  validation,
  minimum,
  placeholder,
  onChange,
}) {
  const statementLabel = `postsort-statement-${card.id}`;
  const rank = card.rank > 0 ? `+${card.rank}` : String(card.rank);
  return (
    <Card>
      <CardHeader $color={card.color}>
        {(display.numbers || display.text || display.emojis) && (
          <ContentWrapper>
            {display.emojis && <EmojiDiv aria-hidden="true">{emoji}</EmojiDiv>}
            <TextDiv>
              {display.numbers && <HeaderNumber>{rank}</HeaderNumber>}
              {display.text && <HeaderText>{card.header}</HeaderText>}
            </TextDiv>
            {display.emojis && <EmojiDiv aria-hidden="true">{emoji}</EmojiDiv>}
          </ContentWrapper>
        )}
        <HeaderCardStatement id={statementLabel}>{card.statement}</HeaderCardStatement>
      </CardHeader>
      <DebouncedTextarea
        id={draftKey(card.id)}
        aria-labelledby={statementLabel}
        aria-invalid={required && highlight && validation[card.id] !== true}
        value={value}
        placeholder={placeholder}
        required={required}
        commentId={card.id}
        statementId={card.id}
        sortValue={card.sortValue}
        side={card.side}
        onChange={onChange}
        minWordCountNumber={minimum}
        highlight={highlight}
        highlightObject={validation}
      />
    </Card>
  );
}

const Card = styled.div`
  width: 80vw;
  max-width: 100%;
`;
const CardHeader = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  box-sizing: border-box;
  background-color: ${(props) => props.$color};
  width: 100%;
  min-height: 8vh;
  border-radius: 3px 3px 0 0;
  text-align: center;
  outline: 1px solid black;
  padding: 5px;
`;
const HeaderCardStatement = styled.div`
  background-color: lightgray;
  border-radius: 3px;
  padding: 5px;
  outline: 1px solid darkgray;
  overflow-wrap: anywhere;
`;
const ContentWrapper = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding-inline: 2px;
  max-width: 100%;
`;
const HeaderNumber = styled.span`
  font-weight: bold;
  font-size: 16px;
  line-height: 1;
`;
const EmojiDiv = styled.div`
  flex: 0 0 20px;
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  line-height: 1;

  & svg,
  & img {
    width: 16px;
    height: 16px;
    max-width: 16px;
    max-height: 16px;
    flex-shrink: 0;
    object-fit: contain;
  }
`;
const HeaderText = styled.div`
  padding-top: 2px;
  text-align: center;
  font-size: 4vw;
  line-height: 1.2;
  overflow-wrap: anywhere;
`;
const TextDiv = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  flex-wrap: wrap;
  min-width: 0;
  gap: 4px;
`;
