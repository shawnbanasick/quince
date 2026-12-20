// ** opt 2026-12-20 */

import ReactHtmlParser from "html-react-parser";
import decodeHTML from "../../utilities/decodeHTML";

// Study language HTML is trusted configuration, as in the existing app.
export default function parseTranslation(value) {
  if (typeof value !== "string" || !value) return "";
  try {
    const decoded = decodeHTML(value);
    return typeof decoded === "string" ? ReactHtmlParser(decoded) || "" : "";
  } catch {
    return "";
  }
}
