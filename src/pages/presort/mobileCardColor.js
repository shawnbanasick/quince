// ** opt 2024-06-19 */
// Map colors are ordered from the most negative to the most positive score.
// The middle of an odd-length, symmetric array corresponds to score zero.
const defaults = Object.freeze({
  "-4": "#F98080",
  "-3": "#F8B4B4",
  "-2": "#FBD5D5",
  "-1": "#FDE8E8",
  0: "#F3F4F6",
  1: "#DEF7EC",
  2: "#BCF0DA",
  3: "#84E1BC",
  4: "#31C48D",
});

const color = (value) =>
  typeof value === "string" && value.trim() ? value.trim() : undefined;

export default function mobileCardColor(sortValue, mapObj) {
  const colors = mapObj?.columnHeadersColorsArray;
  const score =
    typeof sortValue === "number" ||
    (typeof sortValue === "string" && sortValue.trim())
      ? Number(sortValue)
      : NaN;

  if (
    Array.isArray(colors) &&
    colors.length % 2 === 1 &&
    Number.isInteger(score)
  ) {
    const midpoint = (colors.length - 1) / 2;
    // A three-column configuration still supports presort scores -2 and +2.
    const index = Math.max(0, Math.min(colors.length - 1, midpoint + score));
    const configured = color(colors[index]);
    if (configured) return configured;
  }

  return defaults[String(sortValue)] ?? "#E5E5E5";
}
