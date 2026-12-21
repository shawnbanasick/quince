import SurveyTextField from "../../utilities/survey/SurveyTextField";

export default function MobileSurveyTextAreaElement(props) {
  return <SurveyTextField {...props} desktop={false} multiline={true} />;
}
