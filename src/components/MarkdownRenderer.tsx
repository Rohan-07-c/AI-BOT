import { useState } from 'react';
import type { ReactNode } from 'react';
import { Clipboard, Check, Play, RefreshCw, X } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import 'highlight.js/styles/github-dark.css';

interface CodeBlockProps {
  language: string;
  code: string;
  children?: ReactNode;
}

// Recursively extract pure text from React/hast node trees (fixing [object Object] from rehype-highlight)
function extractText(node: any): string {
  if (typeof node === 'string') return node;
  if (typeof node === 'number') return String(node);
  if (!node) return '';
  if (Array.isArray(node)) {
    return node.map(extractText).join('');
  }
  if (typeof node === 'object') {
    if ('props' in node && node.props && node.props.children) {
      return extractText(node.props.children);
    }
    if ('children' in node && node.children) {
      return extractText(node.children);
    }
    if ('value' in node && typeof node.value === 'string') {
      return node.value;
    }
  }
  return '';
}

function getSandboxSrcDoc(language: string, code: string): string {
  if (
    language === 'html' ||
    code.trim().toLowerCase().startsWith('<!doctype') ||
    code.trim().toLowerCase().startsWith('<html')
  ) {
    return code;
  }
  if (language === 'css') {
    return `<!DOCTYPE html><html><head><style>${code}</style></head><body style="background:#0d1117;color:#fff;padding:16px;font-family:system-ui,sans-serif;"><h2>CSS Sandbox Preview</h2><div class="preview-box" style="padding:20px;border:1px solid #30363d;border-radius:8px;margin-top:10px;">Example Styled Container</div></body></html>`;
  }
  return `<!DOCTYPE html><html><head><style>
    body{background:#0d1117;color:#fff;padding:12px;font-family:system-ui,sans-serif;margin:0;}
    #console{background:#161b22;padding:10px;border-radius:6px;font-family:monospace;white-space:pre-wrap;font-size:13px;border:1px solid #30363d;max-height:220px;overflow-y:auto;margin-top:8px;}
    .log{color:#7ee787;padding:2px 0;}
    .err{color:#ff7b72;padding:2px 0;}
    #app{min-height:20px;}
  </style></head><body>
    <div id="app"></div>
    <div id="console" aria-live="polite"></div>
    <script>
      const logEl = document.getElementById('console');
      const oldLog = console.log;
      console.log = function(...args) {
        oldLog.apply(console, args);
        const d = document.createElement('div');
        d.className = 'log';
        d.textContent = '> ' + args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ');
        logEl.appendChild(d);
      };
      const oldErr = console.error;
      console.error = function(...args) {
        oldErr.apply(console, args);
        const d = document.createElement('div');
        d.className = 'err';
        d.textContent = '! ' + args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ');
        logEl.appendChild(d);
      };
      try {
        ${code}
      } catch (err) {
        console.error(err.message || err);
      }
    </script>
  </body></html>`;
}

function CodeBlock({ language, code, children }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const [showSandbox, setShowSandbox] = useState(false);
  const [sandboxKey, setSandboxKey] = useState(0);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isRunnable = ['html', 'javascript', 'js', 'jsx', 'css'].includes(
    language?.toLowerCase() || '',
  ) || code.trim().toLowerCase().startsWith('<!doctype') || code.trim().toLowerCase().startsWith('<html');

  return (
    <div className="code-block-wrapper">
      <div className="code-block-header">
        <span className="code-lang-label">{language || 'code'}</span>
        <div className="code-block-actions">
          {isRunnable && (
            <button
              type="button"
              className={`sandbox-run-btn ${showSandbox ? 'active' : ''}`}
              onClick={() => setShowSandbox(!showSandbox)}
              aria-label="Toggle code sandbox preview"
            >
              {showSandbox ? <X size={12} /> : <Play size={12} fill="currentColor" />}
              <span>{showSandbox ? 'Close Sandbox' : 'Run Sandbox'}</span>
            </button>
          )}
          <button
            type="button"
            className={`copy-btn ${copied ? 'copied' : ''}`}
            onClick={handleCopy}
            aria-label="Copy code"
          >
            {copied ? <Check size={12} /> : <Clipboard size={12} />}
            <span>{copied ? 'Copied!' : 'Copy'}</span>
          </button>
        </div>
      </div>
      <pre>
        <code className={language ? `language-${language}` : ''}>{children || code}</code>
      </pre>

      {/* Inline Sandbox Preview Card */}
      {showSandbox && (
        <div className="sandbox-container">
          <div className="sandbox-header">
            <span className="sandbox-title">⚡ Live Sandbox Preview</span>
            <button
              type="button"
              className="sandbox-restart-btn"
              onClick={() => setSandboxKey((k) => k + 1)}
              aria-label="Restart execution"
            >
              <RefreshCw size={12} />
              <span>Restart</span>
            </button>
          </div>
          <iframe
            key={sandboxKey}
            className="sandbox-iframe"
            title="Code Sandbox Preview"
            sandbox="allow-scripts allow-modals"
            srcDoc={getSandboxSrcDoc(language, code)}
          />
        </div>
      )}
    </div>
  );
}

interface MarkdownRendererProps {
  content: string;
  streaming?: boolean;
}

export default function MarkdownRenderer({ content, streaming }: MarkdownRendererProps) {
  return (
    <div className="prose">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight]}
        components={{
          code({ className, children, ...props }) {
            const match = /language-(\w+)/.exec(className ?? '');
            const rawCode = extractText(children).replace(/\n$/, '');
            const isBlock = !!match || rawCode.includes('\n');

            if (isBlock) {
              return (
                <CodeBlock
                  language={match?.[1] ?? ''}
                  code={rawCode}
                >
                  {children}
                </CodeBlock>
              );
            }
            return (
              <code className={className} {...props}>
                {children}
              </code>
            );
          },
          // eslint-disable-next-line jsx-a11y/anchor-has-content
          a({ href, children }) {
            return (
              <a href={href} target="_blank" rel="noopener noreferrer">
                {children}
              </a>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
      {streaming && <span className="cursor" aria-hidden="true" />}
    </div>
  );
}
