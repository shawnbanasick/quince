// ** opt 2026-12-20 */

import useSettingsStore from "../../globalState/useSettingsStore";
import useStore from "../../globalState/useStore";
import ThinningModal from "./ThinningModal";
import parseTranslation from "./parseTranslation";

export default function ConfirmationModal() {
  const lang = useSettingsStore((state) => state.langObj);
  const open = useStore((state) => state.triggerConfirmationFinishedModal);
  const setOpen = useStore(
    (state) => state.setTriggerConfirmationFinishedModal,
  );
  return (
    <ThinningModal
      open={open}
      onClose={() => setOpen(false)}
      heading={parseTranslation(lang?.thinningConfirmModalHead)}
      content={parseTranslation(lang?.thinningConfirmModalText)}
    />
  );
}
