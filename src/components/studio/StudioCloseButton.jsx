import React from 'react';
import { XIcon } from '@phosphor-icons/react';

/** The round close button Sunroom's dialogs and sheets use. */
export default function StudioCloseButton({ label = 'Close', onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="std-close"
    >
      <XIcon weight="bold" size={16} aria-hidden="true" />
    </button>
  );
}
