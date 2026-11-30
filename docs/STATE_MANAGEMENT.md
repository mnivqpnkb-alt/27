# State Management

## Simulator Persistence (`IndexedDB` & `localStorage`)

### Virtual File System (`IndexedDB`: `macos27-vfs`)

User files, directories (Desktop, Documents, Downloads, Pictures, Music, Movies, Applications, Trash), desktop icon positions, icon sizing, and binary uploaded Blobs are persistently stored in IndexedDB (`src/fs/indexedDbFs.ts`, `macos27-vfs` database with `state` and `blobs` object stores) independently from temporary Service Worker caches. Ephemeral object URLs are rehydrated from the `blobs` store on launch, and storage quota errors are surfaced gracefully.

### OS & Application Settings (`localStorage`)

The compiled simulator runtime (`src/runtime/macos27-runtime.js`) manages system preferences and per-application state using Zustand stores persisted in browser `localStorage` under the `macos27:*` namespace:

### Core System & Shared Keys

- `macos27:sys`: System settings (theme light/dark, wallpaper path, accent color, Dock preferences, Lock/Boot preferences).
- `macos27:fs`: Legacy `localStorage` mirror/fallback hydrated and superseded by IndexedDB `macos27-vfs`.
- `macos27:apps`: Running/open window registry, positions, dimensions, and focus order.
- `macos27:clipboard`: Shared simulated clipboard contents.
- `macos27:screenshot`: Captured screenshot state.
- `macos27:settings:pane`, `macos27:appstore:nav`, `macos27:activitymonitor:menu`, `macos27:terminal:menu`: UI navigation state.

### Per-Application Keys

- `macos27:app:finder`, `macos27:app:safari`, `macos27:app:messages`, `macos27:app:mail`, `macos27:app:facetime`, `macos27:app:phone`
- `macos27:app:weather`, `macos27:app:maps`, `macos27:app:stocks`, `macos27:app:music`, `macos27:app:photos`, `macos27:app:podcasts`, `macos27:app:tv`, `macos27:app:voicememos`
- `macos27:app:calendar`, `macos27:app:contacts`, `macos27:app:notes`, `macos27:app:reminders`, `macos27:app:freeform`, `macos27:app:stickies`
- `macos27:app:settings`, `macos27:app:appstore`, `macos27:app:activitymonitor`, `macos27:app:terminal`, `macos27:app:diskutility`
- `macos27:app:calculator`, `macos27:app:clock`, `macos27:app:dictionary`, `macos27:app:chess`, `macos27:app:games`, `macos27:app:home`, `macos27:app:news`

## PWA Shell React Hooks (`src/hooks/`)

- **`usePWAInstall`**: Tracks `beforeinstallprompt`, `appinstalled`, `(display-mode: standalone)` media query changes, platform (`ios` / `android` / `desktop`), and embedded iframe detection (`window.self !== window.top`). Exposes `install()` to trigger the native browser prompt.
- **`useOnlineStatus`**: Subscribes to `window` `online` and `offline` events and initializes from `navigator.onLine`.
