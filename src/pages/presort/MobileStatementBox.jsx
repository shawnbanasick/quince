// ** opt 2024-06-19 */

import styled from "styled-components";
import PropTypes from "prop-types";

const MobileStatementBox = ({ backgroundColor, fontSize, statement }) => (
  <Container
    data-testid="MobileStatementBoxDiv"
    $backgroundColor={backgroundColor}
    $fontSize={Number.isFinite(+fontSize) && +fontSize > 0 ? +fontSize : 2.5}
  >
    <div>{statement}</div>
  </Container>
);

MobileStatementBox.propTypes = {
  backgroundColor: PropTypes.string.isRequired,
  fontSize: PropTypes.number.isRequired,
  statement: PropTypes.node,
};

export default MobileStatementBox;

const Container = styled.div`
  display: flex;
  align-self: center;
  box-sizing: border-box;
  background-color: ${({ $backgroundColor }) => $backgroundColor};
  width: 85vw;
  min-height: 14vh;
  flex-shrink: 0;
  font-size: ${({ $fontSize }) => `${$fontSize}vh`};
  color: ${({ theme }) => theme.mobileText};
  align-items: center;
  justify-content: center;
  border-radius: 3px;
  text-align: center;
  overflow-wrap: anywhere;
  padding: 15px 10px;
  border: 1px solid #36454f;
`;
