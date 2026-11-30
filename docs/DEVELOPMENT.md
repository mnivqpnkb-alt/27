# Development

## Prerequisites

- **Node.js**: v22 (npm package manager)
- **Browser**: Google Chrome (Desktop or Android) or Safari for PWA verification

## Available Scripts (`package.json`)

| Script | Command | Purpose |
|---|---|---|
| `npm run dev` | `vite --host 0.0.0.0 --port 3000` | Starts the Vite dev server on port 3000 with dev-mode service worker enabled. |
| `npm run build` | `vite build` | Builds the production bundle, `dist/manifest.webmanifest`, and `dist/sw.js` into `dist/`. |
| `npm run preview` | `vite preview --host 0.0.0.0 --port 3000` | Serves the production `dist/` directory locally on port 3000 for offline and PWA testing. |
| `npm run serve` | `vite --host 0.0.0.0 --port 3000` | Alias to run Vite exposed on `0.0.0.0:3000`. |
| `npm run typecheck` | `tsc --noEmit` | Type-checks `src/` TypeScript files (`main.tsx`, hooks, components, config). |

## Build Configuration (`vite.config.js`)

- Uses Vite 6's native `esbuild: { jsx: 'automatic' }` transform for `.tsx` files.
- Configures `publicDir: 'public'` so local wallpapers, artwork, media, and icons resolve at `/`.
- Integrates `VitePWA` (`vite-plugin-pwa`) for automatic manifest generation and Workbox precaching.

## Modifying or Extending the PWA Shell

- Add new hooks in `src/hooks/`.
- Add new overlay UI components in `src/components/` and style them in `src/styles/pwa.css` so styles remain independent of the precompiled runtime CSS.
- Register new public media assets in `public/` and ensure their file extensions match `workbox.globPatterns` in `vite.config.js`.
