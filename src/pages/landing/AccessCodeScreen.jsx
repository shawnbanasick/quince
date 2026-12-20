// ** opt 2024-06-19 */

import LogInSubmitButton from "./LogInSubmitButton";
import useLoginForm from "./useLoginForm";
import {
  LoginContainer,
  Header,
  LoginField,
  StorageWarning,
  NativeSubmit,
  localizedHtml,
} from "./loginScreenParts";

const AccessCodeScreen = () => {
  const login = useLoginForm({ requireAccessCode: true });
  const lang = login.lang;
  return (
    <>
      <LoginContainer onSubmit={login.submit} noValidate autoComplete="off">
        <Header>
          <h2>{localizedHtml(lang?.loginHeaderText, "Login")}</h2>
          <hr />
        </Header>
        <NativeSubmit />
        <LoginField
          id="AccessCodeScreen-accessCode"
          label={localizedHtml(lang?.accessInputText, "Access code")}
          warning={localizedHtml(
            lang?.accessCodeWarning,
            "Invalid access code.",
          )}
          error={login.accessCodeError}
          value={login.accessInput}
          onChange={login.changeAccessCode}
          mobile={false}
          autoFocus={true}
          last
          testId="accessCodeInputDiv"
        />
        {login.storageError && <StorageWarning lang={lang} mobile={false} />}
        <LogInSubmitButton
          onClick={login.submit}
          type="submit"
          size="1.5em"
          width="200px"
          height="50px"
          data-testid="submitButtonAccess"
        />
      </LoginContainer>
    </>
  );
};

export default AccessCodeScreen;
