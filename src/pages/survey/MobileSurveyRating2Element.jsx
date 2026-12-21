import SurveyRatingMatrix from "../../utilities/survey/SurveyRatingMatrix";

export default function MobileSurveyRating2Element(props) {
  return <SurveyRatingMatrix {...props} desktop={false} scaleSize={2} />;
}
