// ** opt 2024-06-19 */

import { useState } from "react";
import useStore from "../../globalState/useStore";
import useSettingsStore from "../../globalState/useSettingsStore";
import { assertActiveLandingSession, validateLogin } from "./loginValidation";

const getPartIdInput = (state) => state.userInputPartId;
const getAccessInput = (state) => state.userInputAccessCode;
const getLang = (state) => state.langObj;

// Warnings belong to this screen, not to the session. Keep them visible
// until the corresponding field is edited or the next submission occurs.
export default function useLoginForm({
  requirePartId = false,
  requireAccessCode = false,
}) {
  const lang = useSettingsStore(getLang);
  const partIdInput = useStore(getPartIdInput);
  const accessInput = useStore(getAccessInput);
  const [partIdError, setPartIdError] = useState(false);
  const [accessCodeError, setAccessCodeError] = useState(false);
  const [storageError, setStorageError] = useState(false);

  const changePartId = (event) => {
    useStore.getState().setUserInputPartId(event.target.value);
    setPartIdError(false);
  };

  const changeAccessCode = (event) => {
    useStore.getState().setUserInputAccessCode(event.target.value);
    setAccessCodeError(false);
  };

  const submit = (event) => {
    // Supports both native form submission and the existing custom button's
    // onClick interface, including buttons that don't forward the event.
    event?.preventDefault?.();
    const state = useStore.getState();
    if (state.displayLandingContent) return;

    // Read current store values rather than closing over stale configuration.
    const config = useSettingsStore.getState().configObj;
    const result = validateLogin({
      requirePartId,
      requireAccessCode,
      userInputPartId: state.userInputPartId,
      userInputAccessCode: state.userInputAccessCode,
      configuredAccessCode: config?.accessCode,
    });

    setPartIdError(result.partIdError);
    setAccessCodeError(result.accessCodeError);
    setStorageError(false);
    if (!result.valid) return;

    // Complete persistence first. Do not partially log in on storage failure.
    try {
      assertActiveLandingSession(window.localStorage, window.sessionStorage);
      if (requirePartId) {
        window.localStorage.setItem("partId", result.partId);
      }
    } catch (error) {
      console.error("Unable to complete survey login.", error);
      setStorageError(true);
      return;
    }

    // Keep the existing slice setters (their implementations may have side
    // effects). Only expose the landing page and Next after they have run.
    if (requirePartId) {
      state.setPartId(result.partId);
      state.setUserInputPartId(result.partId);
    }
    setLoginStatus(true);
    useStore.setState({
      displayAccessCodeWarning: false,
      displayPartIdWarning: false,
      displayLandingContent: true,
      displayNextButton: true,
    });
  };

  return {
    lang,
    partIdInput: partIdInput ?? "",
    accessInput: accessInput ?? "",
    partIdError,
    accessCodeError,
    storageError,
    changePartId,
    changeAccessCode,
    submit,
  };
}

// Other KADE screens have also read isLoggedIn from the settings store.
// Synchronize only if that store actually declares this field or setter.
export function setLoginStatus(loggedIn) {
  useStore.getState().setIsLoggedIn(loggedIn);
  const settings = useSettingsStore.getState();
  if (typeof settings.setIsLoggedIn === "function") {
    settings.setIsLoggedIn(loggedIn);
  } else if (Object.prototype.hasOwnProperty.call(settings, "isLoggedIn")) {
    useSettingsStore.setState({ isLoggedIn: loggedIn });
  }
}
