# Assets

All static media, fonts, and PWA icons are stored locally and precached by the Workbox service worker (`dist/sw.js`).

## Static Public Assets (`public/`)

Served directly from `/` in development and copied to `dist/` during production builds.

### Desktop Wallpapers

- `/wallpaper-tahoe-day.jpg` (default)
- `/wallpaper-glass-light.jpg`
- `/wallpaper-glass-dark.jpg`
- `/wallpaper-aurora.jpg`
- `/wallpaper-bigsur.jpg`

### Album, Podcast & Bookmark Artwork

- `/cover-1.jpg` – `/cover-4.jpg`: Used by Music tracks/albums and Safari Start Page favorites.
- `/podcast-cover.jpg`: Used by Podcasts (`The Gradient Hour`).

### Photos App Library

- `/photo-1.jpg` – `/photo-8.jpg`: Local 1200×800 JPEG images seeded into the Photos app (`j6e` photo store).

### Local Audio & Video Media

- `/track-1.mp3` – `/track-4.mp3`: Local MP3 audio tracks for Music app playback (`Neon Skyline`, `Golden Hour`, etc.).
- `/video-1.mp4`, `/video-2.mp4`: Local H.264/AAC MP4 sample videos used by TV and QuickTime Player (replacing the original external MDN/GCS sample video URLs).

### PWA Icons & Manifest Screenshots

- `/icon.svg`: Vector browser favicon.
- `/pwa-192x192.png`: Standard PNG icon (`192×192`, `purpose: "any"`).
- `/pwa-512x512.png`: Standard PNG icon (`512×512`, `purpose: "any"`).
- `/pwa-maskable-512x512.png`: Maskable PNG icon (`512×512`, `purpose: "maskable"`) with 15% safe-zone padding around the emblem.
- `/apple-touch-icon.png`: iOS Safari home screen PNG (`180×180`).
- `/screenshot-desktop.png` (`1280×720`, `form_factor: "wide"`) & `/screenshot-mobile.png` (`540×960`).

## Local Font Assets

- `@fontsource-variable/inter` provides self-hosted `Inter Variable` `.woff2` font files imported via `src/styles/fonts.css` and bundled into `dist/assets/`.
