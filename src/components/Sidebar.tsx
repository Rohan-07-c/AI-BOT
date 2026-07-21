import { Plus, MessageSquare, Trash2, Sparkles, X, Settings } from 'lucide-react';
import type { Conversation } from '../types';

interface SidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  onNew: () => void;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;   // delete a single conversation
  onClear: () => void;              // clear active conversation's messages
  onClearAll: () => void;           // wipe all conversations
  onOpenSettings?: () => void;
}

export default function Sidebar({
  conversations,
  activeId,
  onNew,
  onSelect,
  onDelete,
  onClear,
  onClearAll,
  onOpenSettings,
}: SidebarProps) {
  return (
    <>
      {/* Brand */}
      <div className="sidebar-brand">
        <div className="sidebar-brand-icon">
          <Sparkles size={16} />
        </div>
        <span className="sidebar-brand-name">NeroChat</span>
      </div>

      {/* New Chat Button */}
      <button className="sidebar-new-btn" onClick={onNew} aria-label="New chat">
        <Plus size={15} strokeWidth={2.5} />
        New Chat
      </button>

      {/* Conversation list / Empty state */}
      {conversations.length > 0 ? (
        <>
          <div className="sidebar-label">Recent</div>
          <div className="sidebar-list">
            {conversations.map((c) => (
              <div
                key={c.id}
                className={`sidebar-item-row${c.id === activeId ? ' active' : ''}`}
              >
                {/* Clickable title area */}
                <button
                  className="sidebar-item-btn"
                  onClick={() => onSelect(c.id)}
                  title={c.title}
                  aria-label={`Open conversation: ${c.title}`}
                >
                  <MessageSquare size={13} className="sidebar-item-icon" />
                  <span className="sidebar-item-text">{c.title}</span>
                </button>

                {/* Individual delete button — reveals on hover */}
                <button
                  className="sidebar-delete-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(c.id);
                  }}
                  aria-label={`Delete conversation: ${c.title}`}
                  data-tooltip="Delete chat"
                >
                  <X size={13} />
                </button>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="sidebar-empty">
          <div className="sidebar-empty-icon">
            <MessageSquare size={22} />
          </div>
          <span className="sidebar-empty-title">No conversations yet</span>
          <span className="sidebar-empty-subtitle">Start by typing a prompt below!</span>
        </div>
      )}

      {/* Footer */}
      <div className="sidebar-footer">
        {activeId && (
          <button
            className="sidebar-item sidebar-clear-btn"
            onClick={onClear}
            aria-label="Clear current conversation"
          >
            <Trash2 size={13} className="sidebar-item-icon" />
            Clear conversation
          </button>
        )}
        {conversations.length > 1 && (
          <button
            className="sidebar-item sidebar-clear-btn"
            onClick={onClearAll}
            aria-label="Clear all chats"
          >
            <Trash2 size={13} className="sidebar-item-icon" />
            Clear all chats
          </button>
        )}
        <button
          type="button"
          className="sidebar-api-status clickable"
          onClick={onOpenSettings}
          aria-label="Open settings & API overrides"
        >
          <div className="api-status-left">
            <Settings size={14} className="api-settings-icon" />
            <span>API & Architecture</span>
          </div>
          <span className="api-status-dot" title="Groq API Connected" />
        </button>
      </div>
    </>
  );
}
