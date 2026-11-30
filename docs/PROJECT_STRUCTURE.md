# Project Structure

## Repository Layout

```text
/
├── index.html                  # HTML entry shell with PWA/iOS meta tags & SVG refraction filter
├── package.json                # npm scripts, React 19 shell deps, Vite 6, vite-plugin-pwa, Inter font
├── tsconfig.json               # TypeScript configuration (includes vite/client & vite-plugin-pwa/client)
├── vite.config.js              # Vite + VitePWA configuration (manifest.webmanifest + Workbox)
├── preview.png                 # Repository preview screenshot
├── README.md                   # Repository README
├── docs/                       # Project technical documentation (12 Markdown files)
├── public/                     # Static assets served at / and precached by Workbox
│   ├── icon.svg                # Vector favicon
│   ├── pwa-192x192.png         # Standard PWA icon (192x192, purpose: any)
│   ├── pwa-512x512.png         # Standard PWA icon (512x512, purpose: any)
│   ├── pwa-maskable-512x512.png# Maskable PWA icon with 15% safe zone (512x512)
│   ├── apple-touch-icon.png    # iOS Safari home screen icon (180x180 PNG)
│   ├── screenshot-desktop.png  # Wide manifest screenshot (1280x720)
│   ├── screenshot-mobile.png   # Mobile manifest screenshot (540x960)
│   ├── wallpaper-*.jpg         # 5 desktop wallpapers (Tahoe Day, Aurora, Big Sur, Glass Light/Dark)
│   ├── cover-*.jpg             # 4 music/bookmark covers + podcast-cover.jpg
│   ├── photo-*.jpg             # 8 local Photos app images
│   ├── track-*.mp3             # 4 local Music app audio tracks
│   └── video-1.mp4, video-2.mp4# 2 local sample videos for TV / QuickTime Player
└── src/
    ├── main.tsx                # App entry: initializes viewport/guards/VFS/viewers, runtime, SW & PWA UI
    ├── vite-env.d.ts           # Vite & PWA TypeScript ambient declarations
    ├── config/
    │   └── pwa.ts              # PWA metadata constants
    ├── fs/
    │   └── indexedDbFs.ts      # Persistent IndexedDB VFS (macos27-vfs state + blobs) & Finder-only import/clipboard bridge
    ├── os/
    │   ├── desktopViewport.ts  # Permanent scaled desktop mode (<1024px) & keyboard-stable coordinate virtualization
    │   ├── contextMenuGuard.ts # Native contextmenu/pinch suppression, keyboard dismiss & touch long-press menu dispatch
    │   └── fileTypesAndApps.ts # Filename parser/validator, extensible MIME detector & Default Application Registry
    ├── hooks/
    │   ├── usePWAInstall.ts    # Native install prompt, standalone & platform detection
    │   └── useOnlineStatus.ts  # Browser online/offline connectivity state
    ├── components/
    │   ├── PWAInstallPrompt.tsx# Floating Liquid Glass install pill & platform guide sheet
    │   ├── OfflineIndicator.tsx# Top-center offline status pill
    │   └── viewers/
    │       ├── PdfViewer.tsx            # Local PDF.js multi-page renderer with zoom/search/fullscreen
    │       ├── HtmlSandboxViewer.tsx    # Opaque-origin sandboxed HTML iframe preview & source view
    │       ├── UnsupportedFileViewer.tsx# Metadata & download card for unsupported file types
    │       └── viewerBridge.ts          # React 19 mount bridge for PreviewApp viewers
    ├── styles/
    │   ├── fonts.css           # Local @fontsource-variable/inter import & --font-ui override
    │   ├── pwa.css             # Deterministic Liquid Glass styles for PWA overlay UI
    │   └── phase2.css          # Viewport lock, user-select guard, 60 FPS drag classes, viewer styles
    └── runtime/
        ├── macos27-runtime.js  # Patched macOS 27 desktop & application bundle (rAF/translate3d/VFS/viewers)
        └── macos27-runtime.css # Precompiled Tailwind + Liquid Glass CSS tokens & styles
```

## Logical Source Tree Inside `src/runtime/macos27-runtime.js`

The compiled runtime preserves JSX `code-path` annotations mapping to the 98 original source modules:

- `src/main.tsx`, `src/App.tsx`
- `src/os/MacOS.tsx` and `src/os/components/*` (22 OS shell components)
- `src/apps/finder/*` (9 Finder & Launchpad modules)
- `src/apps/communication/*` (7 modules)
- `src/apps/internet/*` (22 modules across Safari, Maps, Weather, Stocks)
- `src/apps/media/*` (8 modules)
- `src/apps/productivity/*` (8 modules)
- `src/apps/system/*` (10 modules)
- `src/apps/utilities/*` (9 modules)
