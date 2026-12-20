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

const MobileLogInScreen = () => {
  const login = useLoginForm({ requirePartId: true, requireAccessCode: true });
  const lang = login.lang;
  return (
    <>
      <WelcomeText $mobile>{localizedHtml(lang?.loginWelcomeText)}</WelcomeText>
      <LoginContainer
        $mobile
        $combined
        onSubmit={login.submit}
        noValidate
        autoComplete="off"
      >
        <Header $mobile $combined>
          <h2>{localizedHtml(lang?.loginHeaderText, "Login")}</h2>
          <hr />
        </Header>
        <NativeSubmit />
        <LoginField
          id="MobileLogInScreen-partId"
          label={localizedHtml(lang?.loginPartIdText, "Participant ID")}
          warning={localizedHtml(
            lang?.partIdWarning,
            "Please enter a participant ID.",
          )}
          error={login.partIdError}
          value={login.partIdInput}
          onChange={login.changePartId}
          mobile={true}
          autoFocus={false}
          last={false}
        />
        <LoginField
          id="MobileLogInScreen-accessCode"
          label={localizedHtml(lang?.accessInputText, "Access code")}
          warning={localizedHtml(
            lang?.accessCodeWarning,
            "Invalid access code.",
          )}
          error={login.accessCodeError}
          value={login.accessInput}
          onChange={login.changeAccessCode}
          mobile={true}
          autoFocus={false}
          last
        />
        {login.storageError && <StorageWarning lang={lang} mobile={true} />}
        <LogInSubmitButton
          onClick={login.submit}
          type="submit"
          size="1.0em"
          width="120px"
          height="30px"
        />
      </LoginContainer>
    </>
  );
};

export default MobileLogInScreen;
