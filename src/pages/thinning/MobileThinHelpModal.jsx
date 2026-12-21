// ** opt. 2024-12-21 **

import ReactHtmlParser from "html-react-parser";

import useStore from "../../globalState/useStore";
import useSettingsStore from "../../globalState/useSettingsStore";

import decodeHTML from "../../utilities/decodeHTML";
import MobileModal from "../../utilities/MobileModal";

export function MobileThinHelpModal({ modalHead, showArrow = true, showGuidanceOnClose }) {
  const lang = useSettingsStore((s) => s.langObj) ?? {};
  const trigger = useStore((s) => s.triggerMobileThinHelpModal);
  const setTrigger = useStore((s) => s.setTriggerMobileThinHelpModal);
  const setGuidance = useStore((s) => s.setTriggerMobileThinGuidanceModal);
  const shouldGuide =
    showGuidanceOnClose ??
    (modalHead != null && modalHead !== "" && (!Array.isArray(modalHead) || modalHead.length > 0));
  return (
    <MobileModal
      id="legacyMobileThinHelp"
      head={ReactHtmlParser(decodeHTML(lang.mobileThinHelpModalHead ?? ""))}
      text={ReactHtmlParser(decodeHTML(lang.mobileThinHelpModalText ?? ""))}
      trigger={trigger}
      setTrigger={setTrigger}
      showArrow={showArrow}
      onClose={() => {
        if (shouldGuide) setGuidance(true);
      }}
    />
  );
}
