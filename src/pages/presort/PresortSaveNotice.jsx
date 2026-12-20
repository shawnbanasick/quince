// ** opt 2026-12-20 */

import React from "react";
import styled from "styled-components";

export default function PresortSaveNotice({
  error,
  needsRestart,
  ready,
  retry,
}) {
  if (!error) return null;
  return (
    <Notice role="alert">
      <span>{error}</span>
      {!ready && (
        <button type="button" onClick={retry}>
          {needsRestart ? "Restart presort" : "Retry"}
        </button>
      )}
    </Notice>
  );
}

const Notice = styled.div`
  position: fixed;
  top: 52px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 1000;
  max-width: calc(100% - 24px);
  box-sizing: border-box;
  padding: 10px 14px;
  background: #fff5f5;
  color: #8b2525;
  border: 1px solid #bd4444;
  border-radius: 6px;
  display: flex;
  gap: 12px;
  align-items: center;
  button {
    white-space: nowrap;
  }
`;
