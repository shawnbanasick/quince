// ** opt 2026-12-20 */

import React from "react";
import ReactHtmlParser from "html-react-parser";
import decodeHTML from "../../utilities/decodeHTML";
import useSettingsStore from "../../globalState/useSettingsStore";
import useStore from "../../globalState/useStore";
import PresortMessageModal from "./PresortMessageModal";

const PresortPreventNavModal = () => {
  const lang = useSettingsStore((state) => state.langObj);
  const open = useStore(
    (state) =>
      state.triggerPresortPreventNavModal && !state.triggerPresortModal,
  );
  const close = useStore((state) => state.setTriggerPresortPreventNavModal);
  return (
    <PresortMessageModal
      open={open}
      onClose={() => close(false)}
      headingId="presortPreventNavHeading"
      heading={
        ReactHtmlParser(decodeHTML(lang.presortPreventNavModalHead)) || ""
      }
      content={
        ReactHtmlParser(decodeHTML(lang.presortPreventNavModalText)) || ""
      }
    />
  );
};

export default PresortPreventNavModal;
