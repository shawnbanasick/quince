import useSettingsStore from "../../globalState/useSettingsStore";
import useStore from "../../globalState/useStore";
import SurveyDesktopModal from "../../utilities/survey/SurveyDesktopModal";

export default function AnswerAllSurveyQuestionsModal() {
  const lang = useSettingsStore((state) => state.langObj);
  const trigger = useStore((state) => state.triggerSurveyPreventNavModal);
  const setTrigger = useStore((state) => state.setTriggerSurveyPreventNavModal);
  return (
    <SurveyDesktopModal id="survey-required-answers" open={trigger} onClose={() => setTrigger(false)}
      head={lang?.surveyPreventNavModalHead} text={lang?.surveyPreventNavModalText}
      fallbackHead="Please review your survey responses" />
  );
}
