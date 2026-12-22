// A conservative application limit, not a browser or mailto standard.
export const MAX_MAILTO_LENGTH = 1800;

export function buildRecoveryEmail(address, subject, formattedResults) {
  const recipient = typeof address === "string" ? address.trim() : "";
  const validEmail = /^[^\s@?&#,;<>]+@[^\s@?&#,;<>]+\.[^\s@?&#,;<>]+$/.test(recipient);
  if (!validEmail) return { address: "", href: undefined, prefilledHref: undefined };

  try {
    const href =
      `mailto:${encodeURIComponent(recipient).replace(/%40/g, "@")}` +
      `?subject=${encodeURIComponent(String(subject ?? "").replace(/[\r\n]/g, " "))}`;
    let prefilledHref;
    if (typeof formattedResults === "string" && formattedResults.length > 0) {
      try {
        // RFC 6068 specifies CRLF for line breaks in the message body.
        const body = formattedResults.replace(/\r\n|\r|\n/g, "\r\n");
        // Encoding cannot make a string shorter, so skip obviously long bodies.
        if (href.length + 6 + body.length <= MAX_MAILTO_LENGTH) {
          const candidate = `${href}&body=${encodeURIComponent(body)}`;
          if (candidate.length <= MAX_MAILTO_LENGTH) prefilledHref = candidate;
        }
      } catch {
        // If body encoding fails, the empty draft and other methods still work.
      }
    }
    return { address: recipient, href, prefilledHref };
  } catch {
    // An invalid Unicode sequence must not prevent other recovery options.
    return { address: recipient, href: undefined, prefilledHref: undefined };
  }
}

export function recoveryFilename(participantRandomId) {
  const safeId = String(participantRandomId ?? "")
    .replace(/[^a-zA-Z0-9_-]/g, "")
    .slice(0, 60);
  return `my_Q-sort_results${safeId ? "_" + safeId : ""}.txt`;
}

export function supportsFileShare(file, browser = globalThis.navigator) {
  if (!file || typeof browser?.share !== "function" ||
      typeof browser?.canShare !== "function") return false;
  try {
    return browser.canShare({ files: [file] });
  } catch {
    return false;
  }
}

// Best-effort compatibility fallback for older browsers and restricted clipboard
// contexts. Call synchronously from a user click whenever possible.
export function copyWithLegacyTextarea(text, doc = globalThis.document) {
  if (!doc?.body || typeof doc.execCommand !== "function") return false;

  const previousFocus = doc.activeElement;
  let field;
  try {
    field = doc.createElement("textarea");
    field.value = text;
    field.readOnly = true;
    field.tabIndex = -1;
    // Keep it in the viewport and selectable, without scrolling or iOS zoom.
    Object.assign(field.style, {
      position: "fixed",
      top: "0",
      left: "0",
      width: "1px",
      height: "1px",
      padding: "0",
      border: "0",
      opacity: "0",
      fontSize: "16px",
      pointerEvents: "none",
    });
    doc.body.appendChild(field);
    field.focus({ preventScroll: true });
    field.select();
    field.setSelectionRange(0, field.value.length);
    return doc.execCommand("copy") === true;
  } catch {
    return false;
  } finally {
    if (field?.parentNode) field.parentNode.removeChild(field);
    try {
      previousFocus?.focus?.({ preventScroll: true });
    } catch {
      // Restoring focus is optional; copying may already have succeeded.
    }
  }
}
