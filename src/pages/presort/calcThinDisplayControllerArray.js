// Preserve the alternating right/left scheduling and strict less-than
// rule: if the entire remainder fits in the column, no selection is needed.
export function buildThinDisplayControllerArray(
  remainingPosCount, remainingNegCount, sortRightArrays, sortLeftArrays,
) {
  const validCount = (v) => v != null && typeof v !== "boolean" &&
    String(v).trim() !== "" && Number.isSafeInteger(Number(v)) && Number(v) >= 0;
  if (!validCount(remainingPosCount) || !validCount(remainingNegCount) ||
      !Array.isArray(sortRightArrays) || !Array.isArray(sortLeftArrays)) {
    throw new Error("Invalid thinning controller input.");
  }
  const validate = (entries) => {
    const seen = new Set();
    for (const entry of entries) {
      if (!Array.isArray(entry) || entry[0] == null || !validCount(entry[1]) ||
          seen.has(String(entry[0]))) throw new Error("Invalid thinning column definition.");
      seen.add(String(entry[0]));
    }
  };
  validate(sortRightArrays);
  validate(sortLeftArrays);
  const result = [];
  const remaining = { right: Number(remainingPosCount), left: Number(remainingNegCount) };
  const iterations = { right: 0, left: 0 };
  for (let i = 0; i < Math.max(sortRightArrays.length, sortLeftArrays.length); i++) {
    for (const [side, entries] of [["right", sortRightArrays], ["left", sortLeftArrays]]) {
      if (!entries[i]) continue;
      const [targetCol, rawMax] = entries[i];
      const maxNum = Number(rawMax);
      if (maxNum > 0 && maxNum < remaining[side]) {
        result.push({ targetCol, maxNum, side, iteration: ++iterations[side] });
        remaining[side] -= maxNum;
      }
    }
  }
  return result;
}

// Presort's existing caller persists this return value. A null schedule
// deliberately fails closed in Thinning rather than crashing the presort
// effect or masquerading as an empty, successfully completed schedule.
export default function calcThinDisplayControllerArray(...args) {
  try {
    return buildThinDisplayControllerArray(...args);
  } catch (error) {
    console.error("Unable to build thinning schedule.", error);
    return null;
  }
}
