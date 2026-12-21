// ** opt. 2024-12-21 **

import ReactHtmlParser from "html-react-parser";

import useStore from "../../globalState/useStore";
import useSettingsStore from "../../globalState/useSettingsStore";

import decodeHTML from "../../utilities/decodeHTML";
import MobileModal from "../../utilities/MobileModal";

export default function MobileThinPreventNavModal() {
  const lang = useSettingsStore((s) => s.langObj) ?? {};
  const trigger = useStore((s) => s.triggerMobileThinPreventNavModal);
  const setTrigger = useStore((s) => s.setTriggerMobileThinPreventNavModal);
  return (
    <MobileModal
      id="legacyMobileThinPreventNav"
      head={ReactHtmlParser(decodeHTML(lang.mobileThinPreventNavModalHead ?? ""))}
      text={ReactHtmlParser(decodeHTML(lang.mobileThinPreventNavModalText ?? ""))}
      trigger={trigger}
      setTrigger={setTrigger}
      closeOnOverlayClick={true}
      showArrow={false}
    />
  );
}
