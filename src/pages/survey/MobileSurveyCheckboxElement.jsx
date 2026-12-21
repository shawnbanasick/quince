import SurveyChoiceField from "../../utilities/survey/SurveyChoiceField";

export default function MobileSurveyCheckboxElement(props) {
  return <SurveyChoiceField {...props} desktop={false} multiple={true} />;
}
