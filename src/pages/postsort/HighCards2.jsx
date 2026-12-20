import { useState } from "react";
import { getInvalidPostsortKeys } from "../../utilities/getInvalidPostsortKeys";
import styled from "styled-components";
import ReactHtmlParser from "html-react-parser";
import decodeHTML from "../../utilities/decodeHTML";
import {
  getCardComment,
  getCommentKey,
} from "../../utilities/postsortCommentStorage";
import useSettingsStore from "../../globalState/useSettingsStore";
import useStore from "../../globalState/useStore";
import { Modal } from "react-responsive-modal";
import Emoji1 from "../../assets/emoji1.svg?react";
import Emoji2 from "../../assets/emoji2.svg?react";
import Emoji3 from "../../assets/emoji3.svg?react";
import Emoji5 from "../../assets/emoji5.svg?react";
import getColumnDisplayInfo from "../../utilities/getColumnDisplayInfo";

/* eslint react/prop-types: 0 */

const isEnabled = (value) => value === true || value === "true";
const isLabelEnabled = (value) =>
  value != null && value !== false && value !== "false";

const getConfigObj = (state) => state.configObj;
const getMapObject = (state) => state.mapObj;
const getShowPostsortCommentHighlighting = (state) =>
  state.showPostsortCommentHighlighting;
const Emoji = ({ selector }) => {
  switch (selector?.[0]) {
    case "emoji5Array":
      return <Emoji5 aria-hidden="true" />;
    case "emoji4Array":
      return <Emoji3 aria-hidden="true" />;
    case "emoji3Array":
      return <Emoji2 aria-hidden="true" />;
    case "emoji2Array":
      return <Emoji1 aria-hidden="true" />;
    default:
      return null;
  }
};

const HighCards2Display = ({
  agreeObj,
  cardFontSize,
  height,
  highCards2 = [],
  commentsByCardId,
  activeComments,
  onCommentChange,
}) => {
  const [imageSource, setImageSource] = useState(null);
  const [comparisonImages, setComparisonImages] = useState([]);
  const configObj = useSettingsStore(getConfigObj);
  const mapObj = useSettingsStore(getMapObject);
  const showPostsortCommentHighlighting = useStore(
    getShowPostsortCommentHighlighting,
  );
  const {
    columnDisplay2: columnDisplay,
    placeholder,
    placedOn,
  } = agreeObj ?? {};

  const useImages = isEnabled(configObj?.useImages);
  const commentsRequired = isEnabled(configObj?.postsortCommentsRequired);
  const minWordCountRequired = isEnabled(configObj?.requireMinCommentLength);
  const configuredWordCount = Number(configObj?.minWordCountValuePostsort);
  const minWordCountValue = Number.isFinite(configuredWordCount)
    ? Math.max(0, configuredWordCount)
    : 0;

  // Derive highlighting from the latest persisted comments and settings.
  // No separate effect or mutable per-card highlighting variable is needed.
  const shouldValidate =
    commentsRequired && isEnabled(showPostsortCommentHighlighting);

  const invalidKeys = shouldValidate
    ? new Set(
        getInvalidPostsortKeys(
          highCards2.map((_, index) => getCommentKey(columnDisplay, index)),
          activeComments,
          { minWordCountRequired, minWordCountValue },
        ),
      )
    : new Set();

  const handleOpenImageModal = (event, src) => {
    if (!src) return;

    if (!event.shiftKey) {
      setImageSource(src);
      return;
    }

    // Read at event time so selections from different columns are included.
    const { postsortDualImageArray, setPostsortDualImageArray } =
      useStore.getState();

    const pendingImages = Array.isArray(postsortDualImageArray)
      ? postsortDualImageArray.filter(Boolean)
      : [];

    const nextImages = [...pendingImages.slice(-1), src];
    setPostsortDualImageArray(nextImages);

    if (nextImages.length === 2) {
      setComparisonImages(nextImages);
    }
  };

  const handleCloseComparison = () => {
    setComparisonImages([]);
    useStore.getState().setPostsortDualImageArray([]);
  };

  if (!agreeObj || !mapObj || !configObj || !Array.isArray(highCards2)) {
    return null;
  }

  const { columnLabel, columnNum, backgroundColor } = getColumnDisplayInfo(
    mapObj,
    columnDisplay,
    placedOn,
  );

  const showNumbers = isLabelEnabled(mapObj.useColLabelNumsPostsort?.[0]);
  const showText = isLabelEnabled(mapObj.useColLabelTextPostsort?.[0]);
  const showEmojis = isLabelEnabled(mapObj.useColLabelEmojiPostsort?.[0]);

  const columnHeader = (
    <RowDiv>
      {showEmojis && (
        <EmojiDiv>
          <Emoji selector={mapObj.emojiArrayType} />
        </EmojiDiv>
      )}
      {showText && <HeaderText>{columnLabel}</HeaderText>}
      {showNumbers && <HeaderNumber>{columnNum}</HeaderNumber>}
      {showEmojis && (
        <EmojiDiv>
          <Emoji selector={mapObj.emojiArrayType} />
        </EmojiDiv>
      )}
    </RowDiv>
  );

  return (
    <>
      {/* Only one instance of each modal per HighCards2Display component. */}
      <Modal
        open={Boolean(imageSource)}
        center
        onClose={() => setImageSource(null)}
        classNames={{
          modal: configObj.imageFormat ?? "",
          overlay: "dualImageOverlay",
        }}
      >
        <img
          src={imageSource ?? undefined}
          style={{ width: "100%", height: "auto" }}
          alt="Enlarged card"
        />
      </Modal>

      <Modal
        open={comparisonImages.length === 2}
        center
        onClose={handleCloseComparison}
        classNames={{ overlay: "dualImageOverlay", modal: "dualImageModal" }}
      >
        {comparisonImages.map((src, index) => (
          <img
            key={index}
            src={src}
            style={{
              width: "49.5%",
              height: "auto",
              marginLeft: index === 1 ? "1%" : 0,
            }}
            alt={`Comparison image ${index + 1}`}
          />
        ))}
      </Modal>

      {highCards2.map((item, index) => {
        const commentKey = getCommentKey(columnDisplay, index);
        const imageSrc = item.element?.props?.src;
        const imageAlt = item.element?.props?.alt ?? "";
        const cardComment = getCardComment(commentsByCardId, item.id);

        const isInvalid = invalidKeys.has(commentKey);

        // Do not interpolate image URLs or alt text into raw HTML.
        // Statement HTML retains the project's existing decoding behavior.
        const content = useImages ? (
          <img src={imageSrc} alt={imageAlt} style={{ pointerEvents: "all" }} />
        ) : (
          ReactHtmlParser(`<div>${decodeHTML(item.statement ?? "")}</div>`)
        );

        const imageInteractions =
          useImages && imageSrc
            ? {
                role: "button",
                tabIndex: 0,
                "aria-label": `Enlarge image ${imageAlt || item.id} (double-click or Enter; hold Shift to compare)`,
                onDoubleClick: (event) => handleOpenImageModal(event, imageSrc),
                onKeyDown: (event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    if (!event.repeat) handleOpenImageModal(event, imageSrc);
                  }
                },
              }
            : {};

        return (
          <Container key={`${columnDisplay}-${item.id}`}>
            <CardTag
              $cardFontSize={cardFontSize}
              $backgroundColor={backgroundColor}
            >
              {columnHeader}
            </CardTag>

            <CardAndTextHolder>
              <Card
                $cardFontSize={cardFontSize}
                $height={height}
                {...imageInteractions}
              >
                {content}
              </Card>

              <TagContainerDiv>
                <CommentArea
                  $highlight={isInvalid}
                  $height={height}
                  $cardFontSize={cardFontSize}
                  data-gramm_editor="false"
                  id={item.id}
                  aria-label={`Comment for card ${item.id}`}
                  aria-invalid={isInvalid}
                  placeholder={placeholder}
                  value={cardComment}
                  onChange={(event) =>
                    onCommentChange(item.id, event.target.value)
                  }
                />
              </TagContainerDiv>
            </CardAndTextHolder>
          </Container>
        );
      })}
    </>
  );
};

export default HighCards2Display;

const Container = styled.div`
  width: 90vw;
  max-width: 1100px;
  margin-top: 50px;
  border-radius: 3px;
  border: 1px solid darkgray;
`;

const CardTag = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  width: 100%;
  background: ${(props) => `${props.$backgroundColor}`};
  font-size: ${(props) => `${props.$cardFontSize}px`};
  color: black;
  height: 1.5em;
`;

const CardAndTextHolder = styled.div`
  display: flex;
  align-content: center;
  background: rgb(224, 224, 224);
  width: 100%;
`;

const CommentArea = styled.textarea`
  padding: 10px;
  margin-top: 2px;
  background-color: ${(props) =>
    props.$highlight ? "rgba(253, 224, 71, .5)" : "whitesmoke"};
  height: ${(props) => `${props.$height}px`};
  font-size: ${(props) => `${props.$cardFontSize}px`};
  box-sizing: border-box;
  width: calc(100% - 6px);
  border: 2px solid darkgray;
  border-radius: 3px;
  outline: ${(props) => (props.$highlight ? "dashed 3px black" : "none")};

  &:focus-visible {
    outline: 3px solid #245ca6;
    outline-offset: 2px;
  }
`;

const TagContainerDiv = styled.div`
  padding-top: 3px;
  width: 100%;
`;

const Card = styled.div`
  padding: 0 2px 0 2px;
  margin: 5px 5px 5px 5px;
  line-height: 1em;
  height: ${(props) => `${props.$height}px`};
  width: 35vw;
  border-radius: 5px;
  font-size: ${(props) => `${props.$cardFontSize}px`};
  display: flex;
  align-items: center;
  user-select: none;
  justify-content: center;
  border: 2px solid black;
  background-color: #f6f6f6;

  &[role="button"] {
    cursor: zoom-in;
  }

  &:focus-visible {
    outline: 3px solid #245ca6;
    outline-offset: 2px;
  }
  text-align: center;

  img {
    object-fit: contain;
    max-width: 100%;
    max-height: 100%;
  }
`;

const EmojiDiv = styled.div`
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;

  svg {
    width: 100%;
    height: 100%;
  }
`;

const RowDiv = styled.div`
  display: flex;
  flex-direction: row;
  gap: 10px;
`;

const HeaderText = styled.div`
  display: flex;
  padding-top: 3px;
  justify-content: center;
  flex-wrap: wrap;
  text-align: center;
  font-weight: bold;
  font-size: clamp(1rem, 1vw, 1.5rem);
  line-height: 0.8rem;
`;

const HeaderNumber = styled.span`
  font-weight: bold;
  padding-top: 3px;
  font-size: clamp(1rem, 1vw, 1.5rem);
  line-height: 1;
`;
