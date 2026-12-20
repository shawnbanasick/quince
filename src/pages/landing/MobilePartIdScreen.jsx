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

const MobilePartIdScreen = () => {
  const login = useLoginForm({ requirePartId: true });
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
          id="MobilePartIdScreen-partId"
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
          last={true}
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

export default MobilePartIdScreen;
