import React, { useState, useEffect } from 'react';
import { X, Key, Zap, Shield, Check, RefreshCw } from 'lucide-react';
import {
  getStoredApiKey,
  setStoredApiKey,
  isStoredLocalMode,
  setStoredLocalMode,
} from '../models';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
  const [apiKey, setApiKey] = useState('');
  const [localMode, setLocalMode] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setApiKey(getStoredApiKey());
      setLocalMode(isStoredLocalMode());
      setSaved(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setStoredApiKey(apiKey);
    setStoredLocalMode(localMode);
    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      onClose();
    }, 800);
  };

  const handleClearKey = () => {
    setApiKey('');
    setStoredApiKey('');
  };

  return (
    <div className="modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="settings-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="settings-modal-header">
          <div className="modal-title-group">
            <Zap size={18} className="modal-title-icon" />
            <div>
              <h3>NeroChat Settings & Architecture</h3>
              <p>Configure client-side inference & Groq API overrides</p>
            </div>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close settings">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSave} className="settings-modal-body">
          {/* Local Mode / Offline Simulation Toggle */}
          <div className="settings-card">
            <div className="settings-card-header">
              <div className="settings-card-title">
                <RefreshCw size={16} className="text-purple-400" />
                <span>Local Mock / Offline Simulation Mode</span>
              </div>
              <label className="toggle-switch">
                <input
                  type="checkbox"
                  checked={localMode}
                  onChange={(e) => setLocalMode(e.target.checked)}
                />
                <span className="toggle-slider" />
              </label>
            </div>
            <p className="settings-card-desc">
              Simulate ultra-fast <strong>~580+ tokens/sec</strong> streaming responses directly in your browser without requiring an internet connection or Groq API quota. Perfect for live demos and testing!
            </p>
          </div>

          {/* BYO API Key Override */}
          <div className="settings-card">
            <div className="settings-card-header">
              <div className="settings-card-title">
                <Key size={16} className="text-purple-400" />
                <span>Bring Your Own (BYO) Groq API Key</span>
              </div>
              {apiKey && (
                <button
                  type="button"
                  className="clear-key-btn"
                  onClick={handleClearKey}
                >
                  Remove override
                </button>
              )}
            </div>
            <p className="settings-card-desc">
              Override the default environment key (<code>VITE_GROQ_API_KEY</code>). Your key is stored securely in your browser's local storage (`localStorage`) and never sent anywhere except directly to Groq's API.
            </p>
            <div className="api-key-input-wrapper">
              <input
                type="password"
                className="api-key-input"
                placeholder="gsk_..."
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                disabled={localMode}
              />
            </div>
            {localMode && (
              <span className="api-key-hint text-amber-400">
                Note: API Key is ignored while Local Mock Mode is enabled.
              </span>
            )}
          </div>

          {/* Architectural Notes */}
          <div className="settings-info-box">
            <Shield size={16} className="flex-shrink-0 text-purple-400 mt-0.5" />
            <div>
              <strong>Pure Client-Side Architecture:</strong> NeroChat streams directly from Groq LPUs via <code>fetch</code> + <code>ReadableStream</code> without any backend relay or Node.js server, ensuring near-zero network overhead (`&lt;50ms` time-to-first-token).
            </div>
          </div>

          {/* Footer actions */}
          <div className="settings-modal-footer">
            <button type="button" className="settings-cancel-btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="settings-save-btn">
              {saved ? (
                <>
                  <Check size={16} /> Saved!
                </>
              ) : (
                'Save Preferences'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
