// ** opt. 2024-12-21 **

import ReactHtmlParser from "html-react-parser";

import useSettingsStore from "../../globalState/useSettingsStore";
import useStore from "../../globalState/useStore";

import decodeHTML from "../../utilities/decodeHTML";
import MobileModal from "../../utilities/MobileModal";

const parse = (value) => ReactHtmlParser(decodeHTML(String(value ?? "")));

export default function MobilePostsortPreventNavModal() {
  const langObj = useSettingsStore((state) => state.langObj);
  const trigger = useStore((state) => state.triggerMobilePostsortPreventNavModal);
  const setTrigger = useStore((state) => state.setTriggerMobilePostsortPreventNavModal);

  return (
    <MobileModal
      head={parse(langObj.mobilePostsortPreventNavModalHead)}
      text={parse(langObj.mobilePostsortPreventNavModalText)}
      trigger={trigger}
      setTrigger={setTrigger}
      showArrow={false}
      height="auto"
    />
  );
}
