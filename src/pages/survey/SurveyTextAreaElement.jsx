import SurveyTextField from "../../utilities/survey/SurveyTextField";

export default function SurveyTextAreaElement(props) {
  return <SurveyTextField {...props} desktop={true} multiline={true} />;
}
