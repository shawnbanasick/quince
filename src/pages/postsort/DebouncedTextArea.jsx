// ** opt. 2024-12-21 **

import { useEffect, useRef, useState } from "react";
import styled from "styled-components";

// Controlled callers (mobile postsort) receive changes synchronously.
// Keep the original debounced API for any other existing callers.
const DebouncedTextarea = ({
  onChange,
  onBlur,
  delay = 50,
  value: controlledValue,
  statementId,
  sortValue,
  commentId,
  side,
  minWordCountNumber,
  highlight,
  highlightObject,
  required,
  placeholder,
  id,
  index: _index,
  ...rest
}) => {
  const controlled = controlledValue !== undefined;
  // Only uncontrolled callers should use individual draft persistence.
  const [localValue, setLocalValue] = useState(() => {
    if (controlled) return "";
    try {
      const value = JSON.parse(localStorage.getItem(id));
      return typeof value === "string" ? value : "";
    } catch {
      return "";
    }
  });
  const value = controlled ? controlledValue : localValue;
  const timer = useRef(null);
  const pending = useRef(null);
  const callback = useRef(onChange);
  callback.current = onChange;
  const metadata = { statementId, sortValue, commentId, side, minWordCountNumber, highlight, id };
  const metadataRef = useRef(metadata);
  metadataRef.current = metadata;

  const flush = () => {
    clearTimeout(timer.current);
    timer.current = null;
    const payload = pending.current;
    pending.current = null;
    if (payload) callback.current?.(payload);
  };
  useEffect(() => {
    if (controlled) return;
    // Legacy behavior: register the restored draft for validation.
    pending.current = { target: { ...metadataRef.current, value } };
    timer.current = setTimeout(flush, delay);
    return () => {
      clearTimeout(timer.current);
      pending.current = null;
    };
    // Initialization only; subsequent changes are scheduled in handleChange.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [controlled, id, delay]);

  const handleChange = (event) => {
    const next = event.target.value;
    const payload = { target: { ...metadata, value: next } };
    if (controlled) {
      onChange?.(payload);
      return;
    }
    setLocalValue(next);
    try {
      localStorage.setItem(id, JSON.stringify(next));
    } catch (error) {
      console.error("Unable to save textarea", error);
    }
    clearTimeout(timer.current);
    pending.current = payload;
    timer.current = setTimeout(flush, delay);
  };

  return (
    <InternalTextArea
      {...rest}
      id={id}
      value={value}
      placeholder={placeholder}
      data-id={statementId}
      onChange={handleChange}
      onBlur={(event) => {
        if (!controlled) flush();
        onBlur?.(event);
      }}
      required={required}
      $incomplete={Boolean(required && highlight && highlightObject?.[statementId] !== true)}
    />
  );
};

export default DebouncedTextarea;

const InternalTextArea = styled.textarea`
  box-sizing: border-box;
  padding: 5px;
  min-height: 12vh;
  width: 80vw;
  max-width: 100%;
  outline: 1px solid #36454f;
  border: none;
  color: ${(props) => props.theme.mobileText};
  border-bottom-right-radius: 3px;
  border-bottom-left-radius: 3px;
  background-color: ${(props) => (props.$incomplete ? "rgba(253, 224, 71, .5)" : "whitesmoke")};
  user-select: text;
  font: inherit;
  resize: vertical;
`;
