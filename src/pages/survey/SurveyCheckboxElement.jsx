import SurveyChoiceField from "../../utilities/survey/SurveyChoiceField";

export default function SurveyCheckboxElement(props) {
  return <SurveyChoiceField {...props} desktop={true} multiple={true} />;
}
