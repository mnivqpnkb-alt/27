# System Architecture

## Dual-Layer Runtime + PWA Shell Architecture

The application boots from `index.html` into `/src/main.tsx`, which initializes two complementary layers without modifying the core simulator's internal state machine:

1. **Local Font & Runtime Layer (`src/main.tsx`)**:
   - Imports `@fontsource-variable/inter` via `src/styles/fonts.css` to provide the `Inter Variable` UI font offline.
   - Imports `src/runtime/macos27-runtime.css` and `src/runtime/macos27-runtime.js`.
   - `macos27-runtime.js` mounts the complete macOS 27 React 18 application into `<div id="root"></div>`.
2. **PWA Lifecycle & Overlay Layer (`#pwa-root`)**:
   - Calls `registerSW({ immediate: true })` from `virtual:pwa-register` to register the Workbox service worker (`/sw.js`).
   - Mounts `<OfflineIndicator />` and `<PWAInstallPrompt />` into `<div id="pwa-root"></div>` at `z-index: 9460`–`10500` so install controls and offline banners stay above macOS windows (`--z-windows: 100`) and Dock (`--z-dock: 9000`) without interfering with desktop interactions.

## Z-Index Layering Stack

Defined as CSS custom properties in `src/runtime/macos27-runtime.css`:

| Token | Value | Layer |
|---|---|---|
| `--z-desktop` | `0` | Wallpaper canvas |
| `--z-desktop-icons` | `10` | Desktop icons & marquee |
| `--z-windows` | `100` | Application window stack |
| `--z-dock` | `9000` | Liquid Glass Dock |
| `--z-menubar` | `9100` | Top Menu Bar |
| `--z-menus` | `9200` | Dropdown & context menus |
| `--z-spotlight` | `9300` | Spotlight search |
| `--z-cc` | `9350` | Control Center |
| `--z-nc` | `9400` | Notification Center |
| `--z-banners` | `9450` | System notification banners |
| `--z-mission` | `9500` | Mission Control |
| `--z-appswitcher` | `9600` | `Cmd+Tab` App Switcher |
| `--z-lock` | `10000` | Lock Screen |
| `--z-boot` | `11000` | Boot Screen |

## SVG Refraction Filter

`index.html` defines an inline `<svg>` containing `<filter id="lg-refraction">` (`feTurbulence` + `feGaussianBlur` + `feDisplacementMap`), referenced in CSS via `url(#lg-refraction)` to produce Liquid Glass optical distortion.

## File Association Registry, Import & Mobile Input Architecture

- **Finder-Only File Import (`src/fs/indexedDbFs.ts`)**: Native file picking is exposed exclusively inside Finder (empty-folder context menu `Import Files`, selected-folder context menu `Import Files`, and Finder Action menu), persisting files and binary Blobs into `macos27-vfs` IndexedDB with duplicate-safe naming and quota rollback.
- **Extension/MIME Detection & Application Registry (`src/os/fileTypesAndApps.ts`)**: Handles multi-dot names, dotfiles, Unicode filenames, unknown extensions (`application/octet-stream`), and an extensible registry mapping extensions and MIME types to installed apps (`TextEdit`, `Preview`, `Music`, `QuickTime Player`, `Finder`), dynamically driving `Open With`, `Get Info`, and persisted default overrides.
- **Mobile Keyboard & Viewport Stability (`src/os/desktopViewport.ts`, `src/os/contextMenuGuard.ts`, `src/styles/phase2.css`)**: Removes automatic `.focus()` / `autoFocus` on app opens, dialogs, and menus; preserves layout height when the virtual keyboard appears (`interactive-widget=overlays-content`); and scales desktop icon cells and labels dynamically with `desktopIconSize`.
