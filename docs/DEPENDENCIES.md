# Dependencies

## Runtime Dependencies (`dependencies`)

| Package | Version | Purpose |
|---|---|---|
| `react` | `^19.3.1` | Renders the modular PWA shell (`#pwa-root`) and isolated file viewer roots. |
| `react-dom` | `^19.3.1` | Mounts React components into `#pwa-root` and isolated file viewer containers. |
| `@fontsource-variable/inter` | `^5.3.0` | Self-hosted `Inter Variable` `.woff2` fonts eliminating external Google Fonts / loli.net CDN dependencies. |
| `pdfjs-dist` | `^6.5.438` | Locally bundled PDF parser, canvas renderer, and worker (`pdf.worker.min.mjs`) for offline PDF viewing. |

## Development Dependencies (`devDependencies`)

| Package | Version | Purpose |
|---|---|---|
| `vite` | `^6.4.3` | Development server and production Rollup/esbuild bundler. |
| `vite-plugin-pwa` | `^2.0.0` | Generates `manifest.webmanifest`, Workbox `sw.js`, and `virtual:pwa-register`. |
| `typescript` | `^7.0.2` | TypeScript compiler used for `npm run typecheck`. |
| `prettier` | `^3.9.5` | Code formatting tool included from the original repository. |
| `@types/react` | `^19.3.3` | TypeScript definitions for React. |
| `@types/react-dom` | `^19.3.0` | TypeScript definitions for ReactDOM. |

## Bundled Runtime Libraries (Inside `src/runtime/macos27-runtime.js`)

The precompiled desktop simulator bundle already includes its own self-contained React 18, Zustand, Lucide icons, and Tailwind utility classes, requiring no external CDN script tags.
