import useSettingsStore from "../../globalState/useSettingsStore";
import useStore from "../../globalState/useStore";
import MobileModal from "../../utilities/MobileModal";
import { renderHTML } from "../../utilities/survey/SurveyQuestionFrame";

// Compatibility wrapper for any callers outside MobileSurvey.
export default function MobileSurveyHelpModal() {
  const lang = useSettingsStore((state) => state.langObj);
  const trigger = useStore((state) => state.triggerMobileSurveyHelpModal);
  const setTrigger = useStore((state) => state.setTriggerMobileSurveyHelpModal);
  return <MobileModal trigger={trigger} setTrigger={setTrigger}
    head={renderHTML(lang?.mobileSurveyHelpModalHead)} text={renderHTML(lang?.mobileSurveyHelpModalText)}
    showArrow={false} height="250px" />;
}
