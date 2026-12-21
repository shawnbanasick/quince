import SurveyChoiceField from "../../utilities/survey/SurveyChoiceField";

export default function MobileSurveyRadioElement(props) {
  return <SurveyChoiceField {...props} desktop={false} multiple={false} />;
}
