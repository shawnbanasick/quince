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

const MobileAccessCodeScreen = () => {
  const login = useLoginForm({ requireAccessCode: true });
  const lang = login.lang;
  return (
    <>
      <LoginContainer
        $mobile
        onSubmit={login.submit}
        noValidate
        autoComplete="off"
      >
        <Header $mobile>
          <h2>{localizedHtml(lang?.loginHeaderText, "Login")}</h2>
          <hr />
        </Header>
        <NativeSubmit />
        <LoginField
          id="MobileAccessCodeScreen-accessCode"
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
          width="100px"
          height="30px"
        />
      </LoginContainer>
    </>
  );
};

export default MobileAccessCodeScreen;
