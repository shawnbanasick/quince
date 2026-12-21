import SurveyRatingMatrix from "../../utilities/survey/SurveyRatingMatrix";

export default function MobileSurveyRating7Element(props) {
  return <SurveyRatingMatrix {...props} desktop={false} scaleSize={7} />;
}
