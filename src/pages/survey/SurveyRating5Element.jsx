import SurveyRatingMatrix from "../../utilities/survey/SurveyRatingMatrix";

export default function SurveyRating5Element(props) {
  return <SurveyRatingMatrix {...props} desktop={true} scaleSize={5} />;
}
