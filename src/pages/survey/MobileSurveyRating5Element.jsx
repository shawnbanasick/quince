import SurveyRatingMatrix from "../../utilities/survey/SurveyRatingMatrix";

export default function MobileSurveyRating5Element(props) {
  return <SurveyRatingMatrix {...props} desktop={false} scaleSize={5} />;
}
