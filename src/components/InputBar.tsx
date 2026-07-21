import React, {
  useRef,
  useEffect,
  useCallback,
} from 'react';
import type { KeyboardEvent, FormEvent } from 'react';
import { ArrowUp, Square, Mic, MicOff, Paperclip } from 'lucide-react';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { useFileAttachment, buildAttachmentContext } from '../hooks/useFileAttachment';
import AttachmentChip from './AttachmentChip';

interface InputBarProps {
  onSend: (text: string) => void;
  onStop: () => void;
  isStreaming: boolean;
  disabled?: boolean;
}

// Accepted file types for the picker
const ACCEPTED_TYPES = [
  'image/png',
  'image/jpeg',
  'image/gif',
  'image/webp',
  'application/pdf',
  'text/plain',
  'text/markdown',
  'text/csv',
  'application/json',
].join(',');

export default function InputBar({ onSend, onStop, isStreaming, disabled = false }: InputBarProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── Auto-grow ────────────────────────────────────────
  const autoGrow = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, []);

  useEffect(() => {
    autoGrow();
  }, [autoGrow]);

  // ── Speech recognition ───────────────────────────────
  const { state: speechState, startListening, stopListening, isSupported: micSupported } =
    useSpeechRecognition((text) => {
      const el = textareaRef.current;
      if (!el) return;
      el.value = text;
      autoGrow();
      el.focus();
    });

  const isListening  = speechState === 'listening';
  const isProcessing = speechState === 'processing';

  const handleMicClick = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  // ── File attachment ───────────────────────────────────
  const { attachment, attach: handleFileSelect, remove } = useFileAttachment();

  const handlePaperclipClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
    // Reset input so the same file can be re-selected after removal
    e.target.value = '';
  };

  // ── Submit ───────────────────────────────────────────
  const handleSubmit = (e?: FormEvent) => {
    e?.preventDefault();
    if (isStreaming || disabled) return;
    const el = textareaRef.current;
    if (!el) return;
    const userText = el.value.trim();

    // Need either text or a ready attachment
    const hasAttachment = attachment?.status === 'ready';
    if (!userText && !hasAttachment) return;

    // Stop mic if active before sending
    if (isListening) stopListening();

    // Build the full message: prepend attachment context block if present
    let fullText = userText;
    if (hasAttachment && attachment) {
      const ctx = buildAttachmentContext(attachment);
      fullText = userText ? `${ctx}\n\n${userText}` : ctx;
    }

    onSend(fullText);
    el.value = '';
    autoGrow();
    remove(); // clear attachment after sending
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  // ── Mic label / tooltip ──────────────────────────────
  const micLabel = isListening
    ? 'Stop listening'
    : isProcessing
    ? 'Processing…'
    : 'Voice input';

  return (
    <div className="input-area">
      <div style={{ width: '100%', maxWidth: '760px' }}>

        {/* ── Attachment chip (above input) ── */}
        {attachment && (
          <div className="attachment-row">
            <AttachmentChip attachment={attachment} onRemove={remove} />
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className={`input-wrapper${attachment ? ' has-attachment' : ''}`}>
            <textarea
              ref={textareaRef}
              id="chat-input"
              className="chat-textarea"
              placeholder={
                isListening
                  ? 'Listening…'
                  : isProcessing
                  ? 'Processing speech…'
                  : attachment
                  ? 'Add a message about this file… (optional)'
                  : 'Message NeroChat...'
              }
              rows={1}
              onKeyDown={handleKeyDown}
              onChange={autoGrow}
              disabled={isStreaming}
              autoFocus
              aria-label="Chat message input"
            />

            {/* ── Hidden file input ── */}
            <input
              ref={fileInputRef}
              type="file"
              accept={ACCEPTED_TYPES}
              onChange={handleFileChange}
              style={{ display: 'none' }}
              aria-hidden="true"
              tabIndex={-1}
            />

            {/* ── Bottom Actions Row inside card matching Reference UI ── */}
            <div className="input-bar-actions-row">
              <div className="input-shortcuts">
                <span className="key-badge">Enter</span> send &nbsp;·&nbsp;
                <span className="key-badge">Shift+Enter</span> newline
              </div>

              <div className="input-buttons-right">
                {/* Paperclip button */}
                {!isStreaming && (
                  <button
                    type="button"
                    className={`paperclip-btn${attachment ? ' active' : ''}`}
                    onClick={handlePaperclipClick}
                    aria-label="Attach file"
                    data-tooltip="Attach file"
                  >
                    <Paperclip size={15} />
                  </button>
                )}

                {/* Mic button */}
                {!isStreaming && micSupported && (
                  <button
                    type="button"
                    className={`mic-btn${isListening ? ' listening' : isProcessing ? ' processing' : ''}`}
                    onClick={handleMicClick}
                    aria-label={micLabel}
                    data-tooltip={micLabel}
                  >
                    {isListening ? <MicOff size={15} /> : <Mic size={15} />}
                  </button>
                )}

                {/* Send / Stop button */}
                {isStreaming ? (
                  <button
                    type="button"
                    className="send-btn stop"
                    onClick={onStop}
                    aria-label="Stop generating"
                    data-tooltip="Stop"
                  >
                    <Square size={14} fill="white" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    className="send-btn"
                    aria-label="Send message"
                    data-tooltip="Send"
                  >
                    <ArrowUp size={16} strokeWidth={2.5} />
                  </button>
                )}
              </div>
            </div>
          </div>
        </form>

        <p className="input-hint">
          NeroChat · Llama 3.3 70B via Groq · Shift+Enter for new line
          {isListening && (
            <span className="listening-badge" aria-live="polite">
              &nbsp;· 🎙 Listening — speak now
            </span>
          )}
        </p>
      </div>
    </div>
  );
}
