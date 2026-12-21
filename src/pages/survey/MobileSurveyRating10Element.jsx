import SurveyRatingMatrix from "../../utilities/survey/SurveyRatingMatrix";

export default function MobileSurveyRating10Element(props) {
  return <SurveyRatingMatrix {...props} desktop={false} scaleSize={10} />;
}
