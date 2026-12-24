'use client';

import React, { useState } from 'react';

/** A file input that also takes dropped files. Works with the keyboard. */
export default function FileDrop({
  title,
  hint,
  accept,
  disabled,
  onFile,
}: {
  title: string;
  hint: string;
  accept: string;
  disabled: boolean;
  onFile: (file: File) => void;
}) {
  const [over, setOver] = useState(false);

  return (
    <label
      onDragOver={(e) => {
        e.preventDefault();
        setOver(!disabled);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const file = e.dataTransfer.files[0];
        if (file && !disabled) onFile(file);
      }}
      className={`block px-6 py-12 text-center border-2 border-dashed rounded-xl transition-colors focus-within:border-pen ${
        over ? 'border-pen bg-pen-tint' : 'border-edge'
      } ${disabled ? 'opacity-60' : 'cursor-pointer hover:border-pen hover:bg-field'}`}
    >
      <input
        type="file"
        accept={accept}
        disabled={disabled}
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = ''; // so the same file can be chosen again
          if (file) onFile(file);
        }}
      />
      <span className="block text-lg font-semibold ">{title}</span>
      <span className="block mt-1 text-sm text-muted">{hint}</span>
    </label>
  );
}
