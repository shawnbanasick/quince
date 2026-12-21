// Existing shared CJK-aware word-count helper from the postsort refactor.
const minWordCount = (comment) => {
  if (!comment) return { cjk:0, nonCJK:0, totalWords:0 };
  const cjkRegex = /[\u4E00-\u9FFF\u3400-\u4DBF\u3040-\u309F\u30A0-\u30FF\uFF66-\uFF9F]/g;
  const cjkMatches = comment.match(cjkRegex) || [];
  const nonCJKText = comment.replace(cjkRegex, " ");
  const nonCJKWords = nonCJKText.split(/\s+/).filter(Boolean);
  return { cjk:cjkMatches.length, nonCJK:nonCJKWords.length, totalWords:cjkMatches.length + nonCJKWords.length };
};
export { minWordCount };
