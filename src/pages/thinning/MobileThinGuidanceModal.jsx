// ** opt. 2024-12-21 **

import useStore from "../../globalState/useStore";

import MobileModal from "../../utilities/MobileModal";

export default function MobileThinGuidanceModal({ modalHead, modalText }) {
  const trigger = useStore((s) => s.triggerMobileThinGuidanceModal);
  const setTrigger = useStore((s) => s.setTriggerMobileThinGuidanceModal);
  return (
    <MobileModal
      id="legacyMobileThinGuidance"
      head={modalHead}
      text={modalText}
      trigger={trigger}
      setTrigger={setTrigger}
      showArrow={false}
    />
  );
}
