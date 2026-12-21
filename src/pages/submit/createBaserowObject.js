// Optional argument lets mobile prepare results without a temporary storage write.
// Keep the no-argument desktop API and existing r14-r19 field names.
export default function createBaserowObject(resultsPresort = JSON.parse(localStorage.getItem("resultsPresort"))) {
  if (!resultsPresort || typeof resultsPresort !== "object" || Array.isArray(resultsPresort)) {
    throw new Error("Presort results are missing or invalid.");
  }
  const getCount = (value) => {
    if (value == null || value === "" || !Number.isSafeInteger(Number(value)) || Number(value) < 0) {
      throw new Error("Invalid presort count.");
    }
    return Number(value);
  };
  const getList = (value) => {
    if (typeof value === "string" || Array.isArray(value)) return String(value);
    if (value == null) return "";
    throw new Error("Invalid presort statement list.");
  };
  return {
    r14: `(numPos): ${getCount(resultsPresort.npos)}`,
    r15: `(numNeu): ${getCount(resultsPresort.nneu)}`,
    r16: `(numNeg): ${getCount(resultsPresort.nneg)}`,
    r17: `(pos): ${getList(resultsPresort.posStateNums)}`,
    r18: `(neu): ${getList(resultsPresort.neuStateNums)}`,
    r19: `(neg): ${getList(resultsPresort.negStateNums)}`,
  };
}
