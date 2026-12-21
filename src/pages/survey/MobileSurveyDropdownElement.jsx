import SurveyDropdownField from "../../utilities/survey/SurveyDropdownField";

export default function MobileSurveyDropdownElement(props) {
  return <SurveyDropdownField {...props} desktop={false}  />;
}
