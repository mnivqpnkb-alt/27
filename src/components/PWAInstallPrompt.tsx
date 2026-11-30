import React, { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallPrompt: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, isAndroid, isEmbedded, install } =
    usePWAInstall();
  const [dismissed, setDismissed] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [installing, setInstalling] = useState(false);

  // Suppress UI when already running in standalone PWA mode
  if (isInstalled) {
    return null;
  }

  if (dismissed && !showGuide) {
    return null;
  }

  const handleInstallClick = async () => {
    if (!isInstallable || installing) return;
    setInstalling(true);
    try {
      await install();
    } finally {
      setInstalling(false);
    }
  };

  return (
    <>
      {!dismissed && (
        <div
          className="pwa-install-pill"
          role="region"
          aria-label="Install macOS 27 application"
        >
          {isInstallable ? (
            <button
              type="button"
              onClick={handleInstallClick}
              disabled={installing}
              className="pwa-btn-primary"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              <span>{installing ? 'Installing…' : 'Install macOS 27'}</span>
            </button>
          ) : isIOS ? (
            <button
              type="button"
              onClick={() => setShowGuide(true)}
              className="pwa-btn-primary"
            >
              <span>Install on iOS</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled
                title="Native Chrome install prompt is unavailable in this context"
                className="pwa-btn-disabled"
              >
                <span>Install Unavailable</span>
              </button>
              <button
                type="button"
                onClick={() => setShowGuide(true)}
                className="pwa-btn-secondary"
              >
                How to Install
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Dismiss install prompt"
            className="pwa-btn-close"
          >
            ×
          </button>
        </div>
      )}

      {showGuide && (
        <div
          className="pwa-guide-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-guide-title"
        >
          <div className="pwa-guide-sheet">
            <div className="pwa-guide-header">
              <img
                src="/pwa-192x192.png"
                alt="macOS 27 icon"
                className="pwa-guide-icon"
              />
              <div>
                <h2 id="pwa-install-guide-title" className="pwa-guide-title">
                  Install macOS 27
                </h2>
                <p className="pwa-guide-subtitle">
                  Run as a standalone offline desktop app
                </p>
              </div>
            </div>

            {isIOS ? (
              <ol className="pwa-guide-steps">
                <li>
                  Tap the <strong>Share</strong> button in Safari&apos;s toolbar.
                </li>
                <li>
                  Scroll down and tap <strong>Add to Home Screen</strong>.
                </li>
                <li>
                  Tap <strong>Add</strong> to launch macOS 27 in standalone mode.
                </li>
              </ol>
            ) : isAndroid ? (
              <ol className="pwa-guide-steps">
                <li>
                  Open Chrome&apos;s <strong>⋮</strong> menu in the top-right corner.
                </li>
                <li>
                  Tap <strong>Add to Home screen</strong> or{' '}
                  <strong>Install app</strong>.
                </li>
                <li>
                  Confirm <strong>Install</strong> to add macOS 27 to your launcher.
                </li>
              </ol>
            ) : (
              <ol className="pwa-guide-steps">
                <li>
                  In Google Chrome, click the <strong>Install</strong> icon in the
                  address bar (right side).
                </li>
                <li>
                  Or open{' '}
                  <strong>⋮ → Cast, save, and share → Install page as app…</strong>
                </li>
              </ol>
            )}

            {isEmbedded && (
              <p className="pwa-guide-note">
                This preview is running inside an embedded frame. Open the app URL
                directly in a top-level Chrome tab to enable one-click native
                installation.
              </p>
            )}

            <div className="pwa-guide-actions">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="pwa-btn-primary"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
