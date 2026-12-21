// ** opt. 2024-12-21 **

// Preserve KADE's existing convention: each Han/kana character counts as
// one unit; other languages use whitespace-separated words.
export const minWordCount = (comment) => {
  const text = typeof comment === "string" ? comment.normalize("NFC") : "";
  const cjkRegex = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu;
  const cjk = (text.match(cjkRegex) || []).filter((char) => /[\p{L}\p{N}]/u.test(char)).length;
  const nonCJK = text
    .replace(cjkRegex, " ")
    .split(/\s+/u)
    .filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
  return { cjk, nonCJK, totalWords: cjk + nonCJK };
};
