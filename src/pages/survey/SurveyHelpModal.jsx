import useSettingsStore from "../../globalState/useSettingsStore";
import useStore from "../../globalState/useStore";
import SurveyDesktopModal from "../../utilities/survey/SurveyDesktopModal";

export default function SurveyHelpModal() {
  const lang = useSettingsStore((state) => state.langObj);
  const trigger = useStore((state) => state.triggerSurveyModal);
  const setTrigger = useStore((state) => state.setTriggerSurveyModal);
  return (
    <SurveyDesktopModal id="survey-help" open={trigger} onClose={() => setTrigger(false)}
      head={lang?.surveyModalHead} text={lang?.surveyModalText} fallbackHead="Survey help" />
  );
}
