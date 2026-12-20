// ** opt 2026-12-20 */

import useSettingsStore from "../../globalState/useSettingsStore";
import useStore from "../../globalState/useStore";
import ThinningModal from "./ThinningModal";
import parseTranslation from "./parseTranslation";

export default function ThinningPreventNavModal() {
  const lang = useSettingsStore((state) => state.langObj);
  const open = useStore((state) => state.triggerThinningPreventNavModal);
  const setOpen = useStore((state) => state.setTriggerThinningPreventNavModal);
  return (
    <ThinningModal
      open={open}
      onClose={() => setOpen(false)}
      heading={parseTranslation(lang?.thinningPreventNavModalHead)}
      content={parseTranslation(lang?.thinningPreventNavModalText)}
      padded
    />
  );
}
