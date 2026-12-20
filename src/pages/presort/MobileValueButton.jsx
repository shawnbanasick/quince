// ** opt 2024-06-19 */

import styled from "styled-components";

const MobileValueButton = ({
  color,
  value,
  onClick,
  child,
  children,
  ...rest
}) => (
  <Container
    {...rest}
    type="button"
    $backgroundColor={color}
    value={value}
    onClick={onClick}
  >
    {children ?? child}
  </Container>
);

export default MobileValueButton;

const Container = styled.button`
  display: flex;
  flex: 1 1 0;
  min-width: 0;
  min-height: 44px;
  align-items: center;
  justify-content: center;
  background-color: ${({ $backgroundColor }) => $backgroundColor};
  color: ${({ theme }) => theme.mobileText};
  font-size: 6vw;
  font-weight: bold;
  border: 1px solid #36454f;
  border-radius: 3px;
  padding: 2px;
  cursor: pointer;
  touch-action: manipulation;
  user-select: none;
  &:active {
    opacity: 0.6;
  }
  &:focus-visible {
    outline: 2px solid currentColor;
    outline-offset: 2px;
  }
  &:disabled {
    opacity: 0.5;
    cursor: default;
  }
`;
