'use client';

import { useRef, useState } from 'react';
import type { ImageSet } from './types';

export default function ImageDropzone({
  label,
  setName,
  onFiles,
  existing,
  onRemove,
  disabled,
}: {
  label: string;
  setName: ImageSet;
  onFiles: (files: File[], set: ImageSet) => void | Promise<void>;
  existing?: { src: string; name: string }[];
  onRemove?: (name: string, set: ImageSet) => void | Promise<void>;
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);

  return (
    <div className="field">
      <label>{label}</label>
      <div
        className={`dropzone${drag ? ' drag' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          if (disabled) return;
          const files = Array.from(e.dataTransfer.files).filter((f) =>
            f.type.startsWith('image/'),
          );
          if (files.length) onFiles(files, setName);
        }}
        onClick={() => !disabled && inputRef.current?.click()}
        role="button"
        tabIndex={0}
        aria-disabled={disabled}
      >
        {disabled
          ? 'Save the test first to upload images.'
          : 'Drop images here or click to select. Auto-compressed to webp.'}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        style={{ display: 'none' }}
        onChange={(e) => {
          const files = Array.from(e.target.files || []);
          if (files.length) onFiles(files, setName);
          e.target.value = '';
        }}
      />
      {existing && existing.length > 0 && (
        <div className="thumbs">
          {existing.map((img) => (
            <div className="thumb" key={img.src}>
              <img src={img.src} alt={img.name} />
              {onRemove && (
                <button
                  type="button"
                  onClick={() => onRemove(img.name, setName)}
                  aria-label={`Remove ${img.name}`}
                  title="Remove"
                >
                  ×
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
