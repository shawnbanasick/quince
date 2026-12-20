// ** opt 2024-06-19 */

import ReactHtmlParser from "html-react-parser";
import decodeHTML from "../../utilities/decodeHTML";
import useSettingsStore from "../../globalState/useSettingsStore";
import useStore from "../../globalState/useStore";
import MobileModal from "../../utilities/MobileModal";

const MobilePresortFinishedModal = () => {
  const lang = useSettingsStore((state) => state.langObj);
  const open = useStore(
    (state) =>
      state.triggerMobilePresortFinishedModal &&
      !state.triggerMobilePresortHelpModal &&
      !state.triggerMobilePresortPreventNavModal &&
      !state.triggerMobilePresortRedoModal,
  );
  const close = useStore((state) => state.setTriggerMobilePresortFinishedModal);
  return (
    <MobileModal
      head={ReactHtmlParser(
        decodeHTML(lang?.mobilePresortFinishedModalHead ?? "") || "",
      )}
      text={ReactHtmlParser(
        decodeHTML(lang?.mobilePresortFinishedModalText ?? "") || "",
      )}
      trigger={open}
      setTrigger={close}
      showArrow={false}
      height="300px"
    />
  );
};

export default MobilePresortFinishedModal;
