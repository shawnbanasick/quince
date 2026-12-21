import SurveyTextField from "../../utilities/survey/SurveyTextField";

export default function MobileSurveyTextElement(props) {
  return <SurveyTextField {...props} desktop={false} multiline={false} />;
}
