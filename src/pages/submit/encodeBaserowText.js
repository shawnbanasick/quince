export const encodeBaserowText = (value) => {
  if (typeof value !== "string") {
    return value;
  }

  return value
    .replace(/,/g, "\uFF0C")
    .replace(/"/g, "\uFF02")
    .replace(/;/g, "\uFF1B")
    .replace(/\r\n|\r|\n/g, "\u21B5")
    .replace(/\t/g, "\u21E5");
};
