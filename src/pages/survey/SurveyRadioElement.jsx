import SurveyChoiceField from "../../utilities/survey/SurveyChoiceField";

export default function SurveyRadioElement(props) {
  return <SurveyChoiceField {...props} desktop={true} multiple={false} />;
}
