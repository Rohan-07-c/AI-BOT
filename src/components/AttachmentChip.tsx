import { X, FileText, FileImage, File, Loader2 } from 'lucide-react';
import type { FileAttachment } from '../hooks/useFileAttachment';

interface AttachmentChipProps {
  attachment: FileAttachment;
  onRemove: () => void;
}

function FileIcon({ type }: { type: FileAttachment['fileType'] }) {
  if (type === 'image') return <FileImage size={13} />;
  if (type === 'pdf')   return <FileText  size={13} />;
  return <File size={13} />;
}

export default function AttachmentChip({ attachment, onRemove }: AttachmentChipProps) {
  const isReading = attachment.status === 'reading';
  const isError   = attachment.status === 'error';

  return (
    <div
      className={`attachment-chip${isError ? ' error' : isReading ? ' loading' : ''}`}
      role="status"
      aria-label={`Attached file: ${attachment.name}`}
    >
      {/* Thumbnail for images, icon for others */}
      <div className="chip-icon">
        {attachment.preview ? (
          <img
            src={attachment.preview}
            alt={attachment.name}
            className="chip-thumb"
          />
        ) : isReading ? (
          <Loader2 size={13} className="chip-spinner" />
        ) : (
          <FileIcon type={attachment.fileType} />
        )}
      </div>

      {/* Name + meta */}
      <div className="chip-info">
        <span className="chip-name" title={attachment.name}>
          {attachment.name}
        </span>
        <span className="chip-meta">
          {isReading
            ? 'Reading…'
            : isError
            ? `Error: ${attachment.error}`
            : `${attachment.size} · ${attachment.fileType.toUpperCase()}`}
        </span>
      </div>

      {/* Remove button */}
      <button
        type="button"
        className="chip-remove"
        onClick={onRemove}
        aria-label={`Remove ${attachment.name}`}
        disabled={isReading}
      >
        <X size={12} />
      </button>
    </div>
  );
}
