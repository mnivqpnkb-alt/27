import React from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';

import './styles/fonts.css';
import './styles/pwa.css';
import './styles/phase2.css';
import './runtime/macos27-runtime.css';

import { initDesktopViewport } from './os/desktopViewport';
import { initContextMenuGuard } from './os/contextMenuGuard';
import { installFileRegistryBridge } from './os/fileTypesAndApps';
import { installVfsBridge } from './fs/indexedDbFs';
import { installFileViewersBridge } from './components/viewers/viewerBridge';
import { PWAInstallPrompt } from './components/PWAInstallPrompt';
import { OfflineIndicator } from './components/OfflineIndicator';

// Initialize desktop mode viewport scaling, context-menu guard, and VFS/viewer bridges
// BEFORE loading the simulator runtime so initial layout and store hydration use them.
initDesktopViewport();
initContextMenuGuard();
installFileRegistryBridge();
installVfsBridge();
installFileViewersBridge();

void import('./runtime/macos27-runtime.js');

// Register Workbox service worker for offline-first precaching & safe updates
registerSW({
  immediate: true,
  onNeedRefresh() {},
  onOfflineReady() {},
});

const pwaRootElement = document.getElementById('pwa-root');
if (pwaRootElement) {
  createRoot(pwaRootElement).render(
    <React.StrictMode>
      <OfflineIndicator />
      <PWAInstallPrompt />
    </React.StrictMode>
  );
}
