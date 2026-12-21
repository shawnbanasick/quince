// ** opt. 2024-12-21 **

import ReactHtmlParser from "html-react-parser";
import decodeHTML from "../../utilities/decodeHTML";

import useSettingsStore from "../../globalState/useSettingsStore";
import useStore from "../../globalState/useStore";

import MobileModal from "../../utilities/MobileModal";

const parse = (value) => ReactHtmlParser(decodeHTML(String(value ?? "")));

export default function MobilePostsortHelpModal() {
  const langObj = useSettingsStore((state) => state.langObj);
  const trigger = useStore((state) => state.triggerMobilePostsortHelpModal);
  const setTrigger = useStore((state) => state.setTriggerMobilePostsortHelpModal);

  return (
    <MobileModal
      head={parse(langObj.mobilePostsortHelpModalHead)}
      text={parse(langObj.mobilePostsortHelpModalText)}
      trigger={trigger}
      setTrigger={setTrigger}
      showArrow={false}
      height="auto"
    />
  );
}
