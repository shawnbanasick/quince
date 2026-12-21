import React from "react";

// Mock the Modal component
export const Modal = ({ children, open, onClose, closeIcon, ...props }) => {
  if (!open) return null;

  const id = props.id ?? "react-responsive-modal";

  return (
    <div
      role="dialog"
      id={id}
      data-testid="modal"
      className={props.classNames?.modal}
      onClick={(e) => {
        // Simulate overlay click
        if (e.target === e.currentTarget) {
          onClose?.();
        }
      }}
    >
      {closeIcon}
      {children}
    </div>
  );
};

// Mock the CSS import
export default {};
