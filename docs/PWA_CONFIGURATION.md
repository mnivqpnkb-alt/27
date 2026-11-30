# PWA Configuration

## Web App Manifest (`manifest.webmanifest`)

Generated automatically at `/manifest.webmanifest` by `vite-plugin-pwa` (`vite.config.js`):

- **`id`**: `"/"`
- **`name`**: `"macOS 27"`
- **`short_name`**: `"macOS 27"`
- **`description`**: `"macOS 27 — a pixel-faithful Liquid Glass macOS simulation running entirely in your browser."`
- **`start_url`**: `"/"`
- **`scope`**: `"/"`
- **`display`**: `"standalone"`
- **`orientation`**: `"any"`
- **`theme_color`**: `"#0f172a"`
- **`background_color`**: `"#0f172a"`
- **`icons`**:
  - `/pwa-192x192.png` (`192×192`, `image/png`, `purpose: "any"`)
  - `/pwa-512x512.png` (`512×512`, `image/png`, `purpose: "any"`)
  - `/pwa-maskable-512x512.png` (`512×512`, `image/png`, `purpose: "maskable"`, 15% safe zone)
- **`screenshots`**:
  - `/screenshot-desktop.png` (`1280×720`, `form_factor: "wide"`)
  - `/screenshot-mobile.png` (`540×960`)

## HTML Head Tags (`index.html`)

- `<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover"/>`
- `<meta name="theme-color" content="#0f172a"/>`
- `<meta name="mobile-web-app-capable" content="yes"/>`
- `<meta name="apple-mobile-web-app-capable" content="yes"/>`
- `<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"/>`
- `<meta name="apple-mobile-web-app-title" content="macOS 27"/>`
- `<link rel="icon" type="image/svg+xml" href="/icon.svg"/>`
- `<link rel="apple-touch-icon" href="/apple-touch-icon.png"/>`

## Installation Experience (`usePWAInstall.ts` & `PWAInstallPrompt.tsx`)

1. Captures `beforeinstallprompt` (`event.preventDefault()`) and enables the **"Install macOS 27"** button to invoke `deferredPrompt.prompt()`.
2. Listens for `appinstalled` and `(display-mode: standalone)` changes, hiding the install pill automatically once installed.
3. On iOS Safari (where `beforeinstallprompt` is unsupported), displays **"Install on iOS"** with a Share → Add to Home Screen guide.
4. When native prompt cannot fire (e.g., embedded iframe or browser restriction), shows a disabled indicator paired with **"How to Install"** Chrome instructions without simulating fake installation.
