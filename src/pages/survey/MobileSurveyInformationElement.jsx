import SurveyInformationField from "../../utilities/survey/SurveyInformationField";

export default function MobileSurveyInformationElement(props) {
  return <SurveyInformationField {...props} desktop={false}  />;
}
