import SurveyRatingMatrix from "../../utilities/survey/SurveyRatingMatrix";

export default function SurveyRating2Element(props) {
  return <SurveyRatingMatrix {...props} desktop={true} scaleSize={2} />;
}
