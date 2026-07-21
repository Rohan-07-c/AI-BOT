import { User, RefreshCw, Zap } from 'lucide-react';
import type { Message } from '../types';
import MarkdownRenderer from './MarkdownRenderer';

interface MessageRowProps {
  message: Message;
  isLast?: boolean;
}

// Subtle shimmer skeleton while waiting for first token
function WaitingShimmer() {
  return (
    <div className="waiting-shimmer" aria-hidden="true">
      <div className="shimmer-line w-3/4" />
      <div className="shimmer-line w-1/2" style={{ marginTop: 6 }} />
    </div>
  );
}

export default function MessageRow({ message, isLast }: MessageRowProps) {
  const isUser  = message.role === 'user';
  const isEmpty = message.content === '' && message.streaming;
  const isError = message.error;
  const metrics = message.metrics;

  return (
    <div
      className={[
        'message-row',
        isUser ? 'user' : 'assistant',
        isLast ? 'is-last' : '',
      ].filter(Boolean).join(' ')}
      role="listitem"
      aria-label={isUser ? 'Your message' : 'Assistant message'}
    >
      {/* ── Avatar ── */}
      <div className={`avatar ${isUser ? 'user' : 'assistant'}`} aria-hidden="true">
        {isUser ? (
          <User size={15} strokeWidth={2.2} />
        ) : (
          <svg
            width="17" height="17" viewBox="0 0 24 24"
            fill="none" stroke="currentColor"
            strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
          >
            <path d="M12 2L2 7l10 5 10-5-10-5z" />
            <path d="M2 17l10 5 10-5" />
            <path d="M2 12l10 5 10-5" />
          </svg>
        )}
      </div>

      {/* ── Bubble Wrapper (contains bubble + metrics badge) ── */}
      <div className="bubble-group">
        <div className={[
          'bubble',
          isUser ? 'user' : 'assistant',
          isError ? 'error-bubble' : '',
        ].filter(Boolean).join(' ')}>

          {isUser ? (
            // User: preserve whitespace, show attachment context prefix dimmed
            <UserContent content={message.content} />
          ) : isEmpty ? (
            // Assistant waiting: show shimmer then dots
            <WaitingShimmer />
          ) : (
            // Assistant content: markdown + optional cursor
            <MarkdownRenderer
              content={message.content}
              streaming={message.streaming}
            />
          )}

          {/* Error badge */}
          {isError && (
            <div className="error-badge" role="alert">
              <RefreshCw size={11} />
              <span>Response failed — please try again</span>
            </div>
          )}
        </div>

        {/* ── Technical Metrics Readout Badge (Engineer Catnip!) ── */}
        {!isUser && !isEmpty && !isError && (
          <div className="metrics-badge-container">
            {message.streaming ? (
              <div className="metrics-badge streaming-pulse">
                <Zap size={11} className="metrics-zap" />
                <span>Streaming at <strong>~350+ tokens/sec</strong> via Groq LPU pipeline...</span>
              </div>
            ) : metrics ? (
              <div className="metrics-badge completed">
                <Zap size={11} className="metrics-zap" />
                <span>
                  <strong>{metrics.tokensPerSec} tokens/sec</strong> &nbsp;·&nbsp;
                  {metrics.latencyMs < 1000 ? `${metrics.latencyMs}ms` : `${(metrics.latencyMs / 1000).toFixed(2)}s`} latency &nbsp;·&nbsp;
                  {metrics.totalTokens} tokens &nbsp;·&nbsp;
                  <span className="metrics-model">{metrics.modelName}</span>
                </span>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}

// Separate user content component — trims the file context block for display
function UserContent({ content }: { content: string }) {
  // If message starts with a file context block, split it off
  const fileBlockMatch = content.match(/^(\[User attached[^\]]*\](?:\n<file_content>[\s\S]*?<\/file_content>)?)\n\n?([\s\S]*)$/);
  if (fileBlockMatch) {
    const [, _ctx, userText] = fileBlockMatch;
    return (
      <>
        <div className="user-file-label" aria-label="File attached">
          📎 File attached
        </div>
        {userText && <span style={{ whiteSpace: 'pre-wrap' }}>{userText}</span>}
      </>
    );
  }
  return <span style={{ whiteSpace: 'pre-wrap' }}>{content}</span>;
}
