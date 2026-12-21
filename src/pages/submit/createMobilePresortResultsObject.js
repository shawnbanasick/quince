import { calculatePresortCounts, classifyPresortValue } from "../../utilities/calculatePresortCounts.js";

export default function createMobilePresortResultsObject(presortResults) {
  const result = calculatePresortCounts(presortResults,
    (item) => classifyPresortValue(item.psValue), ",");
  // Keep the legacy property insertion order as well as the comma delimiter.
  const { npos, nneg, nneu, posStateNums, negStateNums, neuStateNums } = result;
  return { npos, nneg, nneu, posStateNums, negStateNums, neuStateNums };
}
