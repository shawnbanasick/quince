// ** opt 2024-06-19 */

import styled from "styled-components";
import ReactHtmlParser from "html-react-parser";
import decodeHTML from "../../utilities/decodeHTML";

// As in Landing, project-authored HTML is assumed to be trusted.
export function localizedHtml(value, fallback = "") {
  return typeof value === "string" && value.trim()
    ? ReactHtmlParser(decodeHTML(value)) || fallback
    : fallback;
}

export const LoginContainer = styled.form`
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: ${({ $mobile }) => ($mobile ? "16px" : "24px")};
  width: ${({ $mobile, $combined }) =>
    $mobile ? ($combined ? "96vw" : "90vw") : $combined ? "800px" : "50vw"};
  max-width: calc(100% - 16px);
  min-height: ${({ $mobile, $combined }) =>
    $mobile && $combined ? "0" : $combined ? "400px" : "300px"};
  margin-top: ${({ $mobile, $combined }) =>
    $mobile && $combined ? "30px" : "50px"};
  margin-bottom: ${({ $mobile, $combined }) =>
    $mobile && $combined ? "10px" : $mobile ? "100px" : "200px"};
  padding: ${({ $mobile }) => ($mobile ? "12px" : "20px")};
  border: 2px solid black;
  border-radius: ${({ $mobile }) => ($mobile ? "5px" : "0")};
  background-color: whitesmoke;
  color: #222;
  overflow-wrap: anywhere;
`;

export const WelcomeText = styled.div`
  box-sizing: border-box;
  width: ${({ $mobile }) => ($mobile ? "100%" : "900px")};
  max-width: 100%;
  padding: ${({ $mobile }) => ($mobile ? "10px" : "0 20px 0 35px")};
  font-size: ${({ $mobile }) => ($mobile ? "16px" : "25px")};
  line-height: 1.3;
  text-align: ${({ $mobile }) => ($mobile ? "center" : "start")};
  overflow-wrap: anywhere;
`;

export const Header = styled.div`
  width: 100%;
  h2 {
    margin: 0;
    font-size: ${({ $mobile, $combined }) =>
      $mobile ? ($combined ? "1.1em" : "1.4em") : "1.5em"};
  }
  hr {
    margin: 5px 0 0;
  }
`;

const FieldContainer = styled.div`
  width: 100%;
  min-width: 0;
`;

const FieldLabel = styled.label`
  display: block;
  font-weight: bold;
  font-size: ${({ $mobile }) => ($mobile ? "0.9em" : "1.17em")};
  margin-bottom: 5px;
`;

const InputRow = styled.div`
  display: flex;
  flex-direction: ${({ $mobile }) => ($mobile ? "column" : "row")};
  flex-wrap: wrap;
  gap: 10px;
  align-items: flex-start;
`;

const StyledInput = styled.input`
  box-sizing: border-box;
  width: 100%;
  max-width: ${({ $mobile }) => ($mobile ? "100%" : "400px")};
  height: 36px;
  padding: 5px;
  font-size: ${({ $mobile }) => ($mobile ? "1rem" : "1.4em")};
`;

const WarningText = styled.div`
  color: #b00020;
  font-weight: bold;
  font-size: ${({ $mobile }) => ($mobile ? "1em" : "1.2em")};
  overflow-wrap: anywhere;
  max-width: 100%;
`;

export function LoginField({
  id,
  label,
  warning,
  error,
  value,
  onChange,
  mobile,
  autoFocus,
  testId,
  last,
}) {
  return (
    <FieldContainer>
      <FieldLabel htmlFor={id} $mobile={mobile}>
        {label}
      </FieldLabel>
      <InputRow $mobile={mobile}>
        <StyledInput
          id={id}
          name={id}
          type="text"
          value={value}
          onChange={onChange}
          $mobile={mobile}
          autoFocus={autoFocus}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          autoComplete="off"
          enterKeyHint={last ? "go" : "next"}
          aria-invalid={error}
          aria-describedby={error ? id + "-error" : undefined}
          data-testid={testId}
        />
        {error && (
          <WarningText id={id + "-error"} role="alert" $mobile={mobile}>
            {warning}
          </WarningText>
        )}
      </InputRow>
    </FieldContainer>
  );
}

export function StorageWarning({ lang, mobile }) {
  return (
    <WarningText role="alert" $mobile={mobile}>
      {localizedHtml(
        lang?.loginStorageWarning,
        "Unable to complete login. Check browser storage, or reopen the survey if another tab has started a new session.",
      )}
    </WarningText>
  );
}

// A native submit control guarantees implicit form submission even if the
// existing LogInSubmitButton renders a type="button" or a non-button element.
// The visible button continues to use the existing onClick interface.
export function NativeSubmit() {
  return <button type="submit" hidden aria-hidden="true" tabIndex={-1} />;
}
