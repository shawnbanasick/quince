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
  WelcomeText,
} from "./loginScreenParts";

const LogInScreen = () => {
  const login = useLoginForm({ requirePartId: true, requireAccessCode: true });
  const lang = login.lang;
  return (
    <>
      <WelcomeText>{localizedHtml(lang?.loginWelcomeText)}</WelcomeText>
      <LoginContainer
        $combined
        onSubmit={login.submit}
        noValidate
        autoComplete="off"
      >
        <Header $combined>
          <h2>{localizedHtml(lang?.loginHeaderText, "Login")}</h2>
          <hr />
        </Header>
        <NativeSubmit />
        <LoginField
          id="LogInScreen-partId"
          label={localizedHtml(lang?.loginPartIdText, "Participant ID")}
          warning={localizedHtml(
            lang?.partIdWarning,
            "Please enter a participant ID.",
          )}
          error={login.partIdError}
          value={login.partIdInput}
          onChange={login.changePartId}
          mobile={false}
          autoFocus={true}
          last={false}
        />
        <LoginField
          id="LogInScreen-accessCode"
          label={localizedHtml(lang?.accessInputText, "Access code")}
          warning={localizedHtml(
            lang?.accessCodeWarning,
            "Invalid access code.",
          )}
          error={login.accessCodeError}
          value={login.accessInput}
          onChange={login.changeAccessCode}
          mobile={false}
          autoFocus={false}
          last
        />
        {login.storageError && <StorageWarning lang={lang} mobile={false} />}
        <LogInSubmitButton
          onClick={login.submit}
          type="submit"
          size="1.5em"
          width="200px"
          height="50px"
        />
      </LoginContainer>
    </>
  );
};

export default LogInScreen;
