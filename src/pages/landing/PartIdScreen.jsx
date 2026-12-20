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

const PartIdScreen = () => {
  const login = useLoginForm({ requirePartId: true });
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
          id="PartIdScreen-partId"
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
          last={true}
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

export default PartIdScreen;
