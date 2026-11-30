# Offline Support

## Service Worker Strategy (`vite.config.js` & `src/main.tsx`)

- **Generator**: `vite-plugin-pwa` (Workbox `generateSW`), registered immediately via `registerSW({ immediate: true })` in `src/main.tsx`.
- **Safe Updates**: `registerType: 'autoUpdate'`, `cleanupOutdatedCaches: true`, `skipWaiting: true`, and `clientsClaim: true` ensure stale caches from previous builds are automatically purged and new service workers activate safely.
- **App Shell & Navigation Fallback**: `navigateFallback: '/index.html'` serves the cached HTML entry for offline navigation requests.
- **Precached Assets**: `globPatterns` precaches all `js`, `mjs`, `css`, `html`, `ico`, `png`, `svg`, `jpg`, `jpeg`, `webp`, `mp3`, `mp4`, `woff`, and `woff2` files up to `10 MiB` (`maximumFileSizeToCacheInBytes: 10 * 1024 * 1024`), ensuring the desktop runtime bundle, PDF.js worker (`pdf.worker.min.mjs`), local Inter font subsets, wallpapers, photos, covers, audio tracks, and sample videos all load offline. User VFS files and binary blobs are stored separately in IndexedDB (`macos27-vfs`) so cache updates never erase user data.

## Offline Verification of Built-In Features

- **100% Offline After Initial Load**: Desktop shell, Dock, Finder, Spotlight, Settings, Terminal, Notes, Reminders, Calendar, Contacts, Freeform, Stickies, TextEdit, Calculator, Clock, Chess, Games, Music, Photos, Podcasts, TV, QuickTime Player, Photo Booth, Voice Memos, Activity Monitor, Disk Utility, Stocks, App Store, News, Home, and Dictionary (which includes a built-in local dictionary `source: "local"`).
- **Local Font & Media Replacements**:
  - Removed external `fonts.loli.net` font requests; replaced with bundled `@fontsource-variable/inter`.
  - Replaced external MDN/GCS video URLs (`flower.mp4`, `BigBuckBunny.mp4`) with local `/video-1.mp4` and `/video-2.mp4`.
  - Provided local `/cover-*.jpg`, `/podcast-cover.jpg`, `/photo-*.jpg`, and `/track-*.mp3` files.

## Remaining Live Network Integrations (Graceful Degradation)

Certain optional features query live public APIs when online and use Workbox runtime caching (`NetworkFirst` / `CacheFirst`) with offline fallback:

- **Weather**: Queries `api.open-meteo.com` (`NetworkFirst` cache, 4s network timeout) when online.
- **Maps**: Queries `nominatim.openstreetmap.org` and `router.project-osrm.org` (`NetworkFirst` cache) and loads OpenStreetMap / ArcGIS tiles only when online.
- **Dictionary**: Uses its built-in local dictionary first and optionally queries `api.dictionaryapi.dev` (`CacheFirst` cache) for unlisted words when online.
- **Safari**: Built-in simulated sites (`Apple`, `Wikipedia`, `GitHub`, `Hacker News`, search) work locally offline.
