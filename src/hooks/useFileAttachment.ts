import { useState, useCallback } from 'react';
import * as pdfjsLib from 'pdfjs-dist';

// Point the PDF.js worker at the bundled copy shipped with pdfjs-dist
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).href;

// ─── Public types ────────────────────────────────────────────────────────────

export type AttachmentFileType = 'image' | 'pdf' | 'text';
export type AttachmentStatus   = 'reading' | 'ready' | 'error';

export type FileAttachment = {
  name:    string;
  fileType: AttachmentFileType;
  status:  AttachmentStatus;
  /** Preview data-URL (images only) */
  preview?: string;
  /** Extracted text content ready for the API */
  content: string;
  /** Friendly file size e.g. "42 KB" */
  size:    string;
  error?:  string;
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatSize(bytes: number): string {
  if (bytes < 1024)        return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function classifyFile(file: File): AttachmentFileType {
  if (file.type.startsWith('image/')) return 'image';
  if (file.type === 'application/pdf') return 'pdf';
  return 'text';
}

// FileReader helpers — wrapped in Promises
function readAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload  = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file);
  });
}

function readAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload  = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

async function readAsArrayBuffer(file: File): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload  = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(file);
  });
}

// Extract all text from a PDF using pdf.js
async function extractPDFText(file: File): Promise<string> {
  const buffer = await readAsArrayBuffer(file);
  const typedArray = new Uint8Array(buffer);
  const pdf = await pdfjsLib.getDocument({ data: typedArray }).promise;

  const pageTexts: string[] = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page    = await pdf.getPage(i);
    const content = await page.getTextContent();
    const text    = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .join(' ');
    pageTexts.push(`--- Page ${i} ---\n${text}`);
  }
  return pageTexts.join('\n\n');
}

// ─── Build the formatted context block sent to the API ───────────────────────

export function buildAttachmentContext(att: FileAttachment): string {
  if (att.fileType === 'image') {
    return (
      `[User attached an image: "${att.name}" (${att.size}). ` +
      `Note: this model is text-only and cannot directly view image pixels. ` +
      `Acknowledge the attachment and ask the user to describe what they need help with.]`
    );
  }
  const label = att.fileType === 'pdf' ? 'PDF document' : 'text file';
  const MAX = 40_000; // ~10k tokens — stay well within Groq context window
  const body = att.content.length > MAX
    ? att.content.slice(0, MAX) + `\n\n[…content truncated at ${MAX} chars…]`
    : att.content;
  return (
    `[User attached a ${label}: "${att.name}" (${att.size})]\n` +
    `<file_content>\n${body}\n</file_content>`
  );
}

// ─── Hook ────────────────────────────────────────────────────────────────────

export function useFileAttachment() {
  const [attachment, setAttachment] = useState<FileAttachment | null>(null);

  const attach = useCallback(async (file: File) => {
    const fileType = classifyFile(file);
    const size     = formatSize(file.size);

    // Set "reading" placeholder immediately so the UI shows a spinner chip
    setAttachment({ name: file.name, fileType, status: 'reading', content: '', size });

    try {
      if (fileType === 'image') {
        const preview = await readAsDataURL(file);
        setAttachment({ name: file.name, fileType, status: 'ready', preview, content: preview, size });

      } else if (fileType === 'pdf') {
        const text = await extractPDFText(file);
        setAttachment({ name: file.name, fileType, status: 'ready', content: text, size });

      } else {
        const text = await readAsText(file);
        setAttachment({ name: file.name, fileType, status: 'ready', content: text, size });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setAttachment(prev => prev
        ? { ...prev, status: 'error', error: msg }
        : null,
      );
    }
  }, []);

  const remove = useCallback(() => setAttachment(null), []);

  return { attachment, attach, remove };
}
