import React from "react";
import ReactHtmlParser from "html-react-parser";
import decodeHTML from "../../utilities/decodeHTML";
import useSettingsStore from "../../globalState/useSettingsStore";
import useStore from "../../globalState/useStore";
import PresortMessageModal from "./PresortMessageModal";

const PresortFinishedModal = () => {
  const lang = useSettingsStore(state => state.langObj);
  const open = useStore(state => state.triggerPresortFinishedModal &&
    !state.triggerPresortModal && !state.triggerPresortPreventNavModal);
  const close = useStore(state => state.setTriggerPresortFinishedModal);
  return (
    <PresortMessageModal
      open={open}
      onClose={() => close(false)}
      headingId="presortFinishedHeading"
      heading={ReactHtmlParser(decodeHTML(lang.presortFinishedModalHead)) || ""}
      content={ReactHtmlParser(decodeHTML(lang.presortFinishedModalText)) || ""}
    />
  );
};

export default PresortFinishedModal;
