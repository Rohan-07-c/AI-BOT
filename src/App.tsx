import { useEffect, useRef, useState, useCallback } from 'react';
import {
  Sun, Moon, PanelLeftClose, PanelLeftOpen, SquarePen,
  Compass, Terminal, Sparkles, Bot, ChevronDown, Check, Settings,
} from 'lucide-react';
import { useChat } from './hooks/useChat';
import MessageRow from './components/MessageRow';
import InputBar from './components/InputBar';
import Sidebar from './components/Sidebar';
import SettingsModal from './components/SettingsModal';
import {
  AVAILABLE_MODELS,
  getStoredModel,
  setStoredModel,
  isStoredLocalMode,
} from './models';

const STARTER_CARDS = [
  {
    title: '⚡ How is this so fast?',
    subtitle: 'Groq LPU vs GPU Architecture',
    prompt: 'Explain how NeroChat achieves 300+ tokens/sec. What is the difference between Groq\'s Language Processing Unit (LPU) architecture and traditional GPUs like NVIDIA H100?',
    icon: Sparkles,
    iconBg: 'rgba(245, 158, 11, 0.16)',
    iconColor: '#f59e0b',
  },
  {
    title: '💻 Interactive Code Sandbox',
    subtitle: 'Generate & run HTML5 Canvas inline',
    prompt: 'Create a complete, interactive retro arcade Snake game using clean HTML5 Canvas, CSS, and Javascript. Make sure it has start/pause controls and score tracking!',
    icon: Terminal,
    iconBg: 'rgba(139, 92, 246, 0.18)',
    iconColor: '#a78bfa',
  },
  {
    title: '🧠 Deep Technical Review',
    subtitle: 'Analyze React RSC vs SPA data fetching',
    prompt: 'Analyze the trade-offs between React Server Components (RSC) and traditional SPA client-side data fetching. Include code examples and performance benchmarks.',
    icon: Compass,
    iconBg: 'rgba(236, 72, 153, 0.16)',
    iconColor: '#f472b6',
  },
  {
    title: '🔧 Architectural Extensibility',
    subtitle: 'Client-side streaming & BYO API keys',
    prompt: 'How does NeroChat implement client-side token-by-token streaming with fetch and ReadableStream without needing a Node.js backend server?',
    icon: Bot,
    iconBg: 'rgba(16, 185, 129, 0.16)',
    iconColor: '#34d399',
  },
];

// Skeleton shimmer for the loading state before first token
function StreamingStatus({ isStreaming }: { isStreaming: boolean }) {
  if (!isStreaming) return null;
  return (
    <div className="streaming-status" aria-live="polite" aria-label="Generating response">
      <span className="streaming-dot" />
      <span className="streaming-dot" />
      <span className="streaming-dot" />
    </div>
  );
}

export default function App() {
  const {
    conversations,
    activeConversation,
    messages,
    isStreaming,
    newConversation,
    setActiveId,
    sendMessage,
    stopStreaming,
    clearMessages,
    deleteConversation,
    clearAllConversations,
  } = useChat();

  const [dark, setDark] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [modelDropdownOpen, setModelDropdownOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [selectedModelId, setSelectedModelId] = useState(getStoredModel());

  const scrollRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const prevMsgCount = useRef(0);

  const activeModel = AVAILABLE_MODELS.find((m) => m.id === selectedModelId) ?? AVAILABLE_MODELS[0];
  const isLocalMode = isStoredLocalMode();

  // Apply theme
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  // Smart scroll — only auto-scroll when new messages appear or streaming
  useEffect(() => {
    const count = messages.length;
    const isNewMessage = count > prevMsgCount.current;
    prevMsgCount.current = count;

    if (isNewMessage || isStreaming) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isStreaming]);

  // Close mobile sidebar on route-equivalent changes
  useEffect(() => {
    setMobileSidebarOpen(false);
  }, [activeConversation?.id]);

  const handleSend = useCallback((text: string) => {
    sendMessage(text);
  }, [sendMessage]);

  const handleStarterClick = useCallback((label: string) => {
    sendMessage(label);
  }, [sendMessage]);

  const handleSelectModel = (id: string) => {
    setSelectedModelId(id);
    setStoredModel(id);
    setModelDropdownOpen(false);
  };

  const showWelcome = messages.length === 0;

  return (
    <div className="app-shell" onClick={() => setModelDropdownOpen(false)}>
      {/* ── Mobile overlay ── */}
      {mobileSidebarOpen && (
        <div
          className="mobile-overlay"
          onClick={() => setMobileSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* ── Sidebar ── */}
      <aside
        className={[
          'sidebar',
          !sidebarOpen ? 'collapsed' : '',
          mobileSidebarOpen ? 'mobile-open' : '',
        ].filter(Boolean).join(' ')}
        aria-label="Conversations sidebar"
      >
        <Sidebar
          conversations={conversations}
          activeId={activeConversation?.id ?? null}
          onNew={() => { newConversation(); setMobileSidebarOpen(false); }}
          onSelect={(id) => { setActiveId(id); setMobileSidebarOpen(false); }}
          onDelete={deleteConversation}
          onClear={clearMessages}
          onClearAll={clearAllConversations}
          onOpenSettings={() => { setSettingsOpen(true); setMobileSidebarOpen(false); }}
        />
      </aside>

      {/* ── Main area ── */}
      <div className="main-area">
        {/* ── Header ── */}
        <header className="header" role="banner" onClick={(e) => e.stopPropagation()}>
          <div className="header-left">
            {/* Desktop sidebar toggle */}
            <button
              className="icon-btn desktop-only"
              onClick={() => setSidebarOpen(p => !p)}
              aria-label={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
              data-tooltip={sidebarOpen ? 'Close sidebar' : 'Open sidebar'}
            >
              {sidebarOpen ? <PanelLeftClose size={17} /> : <PanelLeftOpen size={17} />}
            </button>

            {/* Mobile menu toggle */}
            <button
              className="icon-btn mobile-only"
              onClick={() => setMobileSidebarOpen(p => !p)}
              aria-label="Toggle menu"
            >
              <PanelLeftOpen size={17} />
            </button>

            <div className="header-chat-title-group">
              <div className="header-chat-title">
                {activeConversation?.title || 'New Chat'}
              </div>
              <div className="header-chat-subtitle">
                {isLocalMode ? `${activeModel.id} (Local Mock)` : activeModel.id}
              </div>
            </div>
          </div>

          <div className="header-actions">
            {/* Streaming indicator pill */}
            {isStreaming && (
              <div className="header-streaming-pill" aria-label="Generating">
                <StreamingStatus isStreaming={isStreaming} />
                <span>Generating</span>
              </div>
            )}

            {/* Groq Multi-Model Switcher Picker Badge */}
            <div className="model-picker-wrapper">
              <button
                type="button"
                className="header-model-pill clickable"
                onClick={() => setModelDropdownOpen(!modelDropdownOpen)}
                title="Click to change model or pipeline"
                aria-expanded={modelDropdownOpen}
              >
                <span className="model-pill-dot" />
                <span className="model-pill-text">Groq · {activeModel.name}</span>
                <ChevronDown size={13} className={`model-chevron ${modelDropdownOpen ? 'open' : ''}`} />
              </button>

              {modelDropdownOpen && (
                <div className="model-dropdown-menu" role="menu">
                  <div className="model-dropdown-header">Select LPU Inference Model</div>
                  {AVAILABLE_MODELS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      className={`model-dropdown-item ${m.id === selectedModelId ? 'active' : ''}`}
                      onClick={() => handleSelectModel(m.id)}
                      role="menuitem"
                    >
                      <div className="model-item-top">
                        <span className="model-item-name">{m.name}</span>
                        {m.id === selectedModelId && <Check size={14} className="text-purple-400" />}
                      </div>
                      <div className="model-item-meta">
                        <span className="model-speed-badge">{m.speed}</span>
                        <span className="model-tag">{m.tag}</span>
                      </div>
                    </button>
                  ))}
                  <div className="model-dropdown-footer">
                    <button
                      type="button"
                      className="model-settings-link"
                      onClick={() => { setModelDropdownOpen(false); setSettingsOpen(true); }}
                    >
                      <Settings size={13} />
                      <span>Configure BYO Key / Offline Mock</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* New chat shortcut */}
            <button
              className="icon-btn"
              onClick={newConversation}
              aria-label="New chat"
              data-tooltip="New chat"
            >
              <SquarePen size={16} />
            </button>

            {/* Theme toggle */}
            <button
              className="icon-btn"
              onClick={() => setDark(d => !d)}
              aria-label={dark ? 'Light mode' : 'Dark mode'}
              data-tooltip={dark ? 'Light mode' : 'Dark mode'}
            >
              {dark ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </div>
        </header>

        {/* ── Chat scroll ── */}
        <main
          className="chat-scroll"
          ref={scrollRef}
          aria-label="Chat messages"
          aria-live="polite"
          aria-atomic="false"
        >
          <div className="chat-column" role="list">
            {showWelcome ? (
              <div className="welcome" aria-label="Welcome screen">
                <div className="welcome-icon-ring">
                  <div className="welcome-icon-inner">
                    <Bot size={30} className="welcome-bot-icon" />
                  </div>
                  <span className="welcome-notification-dot" />
                </div>
                <h1 className="welcome-title">
                  How can I help you, <span className="welcome-gradient-text">Developer</span>?
                </h1>
                <p className="welcome-subtitle">
                  NeroChat is powered by ultra-fast Groq LPU inference. Code, execute interactive UI apps, or explore architectures.
                </p>
                <div className="starter-cards-grid" role="group" aria-label="Starter prompts">
                  {STARTER_CARDS.map(({ title, subtitle, prompt, icon: Icon, iconBg, iconColor }) => (
                    <button
                      key={title}
                      className="starter-card"
                      onClick={() => handleStarterClick(prompt)}
                      type="button"
                    >
                      <div className="starter-card-icon" style={{ background: iconBg, color: iconColor }}>
                        <Icon size={16} />
                      </div>
                      <div className="starter-card-text">
                        <div className="starter-card-title">{title}</div>
                        <div className="starter-card-subtitle">{subtitle}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg, i) => (
                <MessageRow
                  key={msg.id}
                  message={msg}
                  isLast={i === messages.length - 1}
                />
              ))
            )}
            <div ref={bottomRef} style={{ height: 1 }} />
          </div>
        </main>

        {/* ── Input ── */}
        <InputBar
          onSend={handleSend}
          onStop={stopStreaming}
          isStreaming={isStreaming}
        />
      </div>

      {/* ── Settings / BYO Key Modal ── */}
      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
}
