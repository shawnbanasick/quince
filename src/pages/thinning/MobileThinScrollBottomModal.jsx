// ** opt. 2024-12-21 **

import ReactHtmlParser from "html-react-parser";

import useStore from "../../globalState/useStore";
import useSettingsStore from "../../globalState/useSettingsStore";

import decodeHTML from "../../utilities/decodeHTML";
import MobileModal from "../../utilities/MobileModal";

export default function MobileThinScrollBottomModal() {
  const lang = useSettingsStore((s) => s.langObj) ?? {};
  const trigger = useStore((s) => s.triggerMobileThinScrollBottomModal);
  const setTrigger = useStore((s) => s.setTriggerMobileThinScrollBottomModal);
  return (
    <MobileModal
      id="legacyMobileThinScrollBottom"
      head={ReactHtmlParser(decodeHTML(lang.mobileThinScrollBottomModalHead ?? ""))}
      text={ReactHtmlParser(decodeHTML(lang.mobileThinScrollBottomModalText ?? ""))}
      trigger={trigger}
      setTrigger={setTrigger}
      closeOnOverlayClick={false}
      showArrow={false}
    />
  );
}
