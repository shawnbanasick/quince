// Convert a position-ordered mobile sort into statement-number order.
// Do not mutate the participant's sort or its characteristics: submitting
// the same data twice must produce the same Baserow payload.
const toNumber = (value) => {
  if (typeof value !== "number" && typeof value !== "string") return NaN;
  if (typeof value === "string" && !value.trim()) return NaN;
  return Number(value);
};

const mobileConvertObjectToBaserowResults = (sortResults, sortCharacteristicsArray) => {
  if (!Array.isArray(sortResults) || !Array.isArray(sortCharacteristicsArray) ||
      sortResults.length === 0 || sortResults.length !== sortCharacteristicsArray.length) {
    throw new Error("Mobile sort results and characteristics must be nonempty arrays with matching lengths.");
  }

  const seen = new Set();
  const sortedResults = Array.from(sortResults, (item, index) => {
    const number = toNumber(item?.statementNum);
    const sortValue = toNumber(sortCharacteristicsArray[index]?.value);
    const presortValue = toNumber(item?.psValue);

    if (!Number.isSafeInteger(number) || number < 1 || seen.has(number)) {
      throw new Error(`Invalid or duplicate statement number at mobile sort position ${index + 1}.`);
    }
    if (!Number.isSafeInteger(sortValue) || !Number.isFinite(presortValue)) {
      throw new Error(`Invalid score or presort value for statement ${number}.`);
    }
    seen.add(number);

    return {
      statementNum: item.statementNum,
      number,
      sortValue: String(sortValue),
      presortVal: presortValue > 0 ? "p" : presortValue < 0 ? "n" : "u",
    };
  }).sort((a, b) => a.number - b.number);

  const resultsText = sortedResults.map((item) => item.sortValue).join("|");
  const presortTraceText = sortedResults
    .map((item) => `${item.statementNum}*${item.presortVal}*${item.sortValue}`)
    .join("|");

  return { r20: `sort: ${resultsText}`, r21: `presortTrace: ${presortTraceText}` };
};

export default mobileConvertObjectToBaserowResults;
