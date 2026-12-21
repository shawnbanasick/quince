import SurveyTextField from "../../utilities/survey/SurveyTextField";

export default function SurveyTextElement(props) {
  return <SurveyTextField {...props} desktop={true} multiline={false} />;
}
