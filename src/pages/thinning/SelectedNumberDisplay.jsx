// ** opt. 2024-12-21 **

import styled from "styled-components";
import ReactHtmlParser from "html-react-parser";

import useSettingsStore from "../../globalState/useSettingsStore";

import decodeHTML from "../../utilities/decodeHTML";

const getLangObj = (state) => state.langObj;

const SelectionNumberDisplay = (props) => {
  const langObj = useSettingsStore(getLangObj) ?? {};
  let selectedText = ReactHtmlParser(decodeHTML(langObj.mobileThinSelectedText ?? "Selected")) || "";

  const selected = Number(props.selected ?? 0);
  const required = Number(props.required ?? 0);
  return (
    <StyledSelectionNumberDisplay $selected={selected} $required={required} role="status" aria-live="polite">
      <p>
        {selectedText}: {selected} / {required}
      </p>
    </StyledSelectionNumberDisplay>
  );
};

export default SelectionNumberDisplay;

const StyledSelectionNumberDisplay = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  width: auto;
  height: 34px;
  padding: 0.25em 0.5em;
  border-radius: 5px;
  border: 0.5px solid #d3d3d3;
  user-select: none;
  font-size: 1.2em;
  color: ${(props) => {
    return props.theme.mobileText;
  }};

  p {
    margin: 0;
    font-size: 1.2rem;
    color: ${(props) => {
      return props.theme.mobileText;
    }};
    font-weight: normal;
  }
  background-color: ${(props) => {
    if (props.$selected === props.$required) {
      return "#BCF0DA";
    } else if (props.$selected > props.$required) {
      return "#FFC5D3";
    } else {
      return "white";
    }
  }};
`;
