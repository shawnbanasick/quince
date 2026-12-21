import { useEffect } from "react";

// Keep browser refresh/tab-close protection independent of React Router.
// Defaults match the original no-props API; route navigation remains unblocked.
export default function PromptUnload({ enabled = true }) {
  useEffect(() => {
    if (!enabled) return;
    const alertUser = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", alertUser);
    return () => window.removeEventListener("beforeunload", alertUser);
  }, [enabled]);
  return null;
}
