import SurveyLikertField from "../../utilities/survey/SurveyLikertField";

export default function MobileSurveyLikertElement(props) {
  return <SurveyLikertField {...props} desktop={false}  />;
}
