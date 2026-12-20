// ** opt 2026-12-20 */

import useSettingsStore from "../../globalState/useSettingsStore";
import useStore from "../../globalState/useStore";
import ThinningModal from "./ThinningModal";
import parseTranslation from "./parseTranslation";

export default function ThinHelpModal() {
  const lang = useSettingsStore((state) => state.langObj);
  const open = useStore((state) => state.triggerThinHelpModal);
  const setOpen = useStore((state) => state.setTriggerThinHelpModal);
  return (
    <ThinningModal
      open={open}
      onClose={() => setOpen(false)}
      heading={parseTranslation(lang?.thinningHelpModalHead)}
      content={parseTranslation(lang?.thinningHelpModalText)}
      padded
    />
  );
}
