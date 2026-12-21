// ** opt. 2024-12-21 **

// hooks/useEmojiArrays.js
import { useMemo } from "react";
import EmojiN5 from "../../../assets/emojiN5.svg?react";
import EmojiN4 from "../../../assets/emojiN4.svg?react";
import EmojiN3 from "../../../assets/emojiN3.svg?react";
import EmojiN2 from "../../../assets/emojiN2.svg?react";
import EmojiN1 from "../../../assets/emojiN1.svg?react";
import Emoji0 from "../../../assets/emoji0.svg?react";
import Emoji1 from "../../../assets/emoji1.svg?react";
import Emoji2 from "../../../assets/emoji2.svg?react";
import Emoji3 from "../../../assets/emoji3.svg?react";
import Emoji4 from "../../../assets/emoji4.svg?react";
import Emoji5 from "../../../assets/emoji5.svg?react";

export const useEmojiArrays = (mapObj) => {
  const emojiArrays = useMemo(() => {
    const emoji5Array = [
      <EmojiN5 key="EmojiN5" />,
      <EmojiN4 key="EmojiN4" />,
      <EmojiN3 key="EmojiN3" />,
      <EmojiN2 key="EmojiN2" />,
      <EmojiN1 key="EmojiN1" />,
      <Emoji0 key="Emoji0" />,
      <Emoji1 key="Emoji1" />,
      <Emoji2 key="Emoji2" />,
      <Emoji3 key="Emoji3" />,
      <Emoji4 key="Emoji4" />,
      <Emoji5 key="Emoji5" />,
    ];

    const emoji4Array = [
      <EmojiN5 key="EmojiN5" />,
      <EmojiN3 key="EmojiN3" />,
      <EmojiN2 key="EmojiN2" />,
      <EmojiN1 key="EmojiN1" />,
      <Emoji0 key="Emoji0" />,
      <Emoji1 key="Emoji1" />,
      <Emoji2 key="Emoji2" />,
      <Emoji3 key="Emoji3" />,
      <Emoji5 key="Emoji5" />,
    ];

    const emoji3Array = [
      <EmojiN3 key="EmojiN3" />,
      <EmojiN2 key="EmojiN2" />,
      <EmojiN1 key="EmojiN1" />,
      <Emoji0 key="Emoji0" />,
      <Emoji1 key="Emoji1" />,
      <Emoji2 key="Emoji2" />,
      <Emoji3 key="Emoji3" />,
    ];

    const emoji2Array = [
      <EmojiN2 key="EmojiN2" />,
      <EmojiN1 key="EmojiN1" />,
      <Emoji0 key="Emoji0" />,
      <Emoji1 key="Emoji1" />,
      <Emoji2 key="Emoji2" />,
    ];

    return {
      emoji5Array,
      emoji4Array,
      emoji3Array,
      emoji2Array,
    };
  }, []);

  const displayArray = useMemo(() => {
    const emojiArrayType = Array.isArray(mapObj?.emojiArrayType) ? mapObj.emojiArrayType[0] : mapObj?.emojiArrayType;
    if (!emojiArrayType) return [];

    return emojiArrays[emojiArrayType] || [];
  }, [mapObj, emojiArrays]);

  return { displayArray };
};
