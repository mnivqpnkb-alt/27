# Styling

## Design System Overview

The UI uses **Liquid Glass** styling compiled into `src/runtime/macos27-runtime.css` (Tailwind CSS utilities + CSS custom properties) paired with `src/styles/fonts.css` and `src/styles/pwa.css`.

## Theme Switching (`[data-theme]`)

The root `<html>` element defaults to `data-theme="light"` and switches to `data-theme="dark"` when Dark Mode is enabled in System Settings or Control Center.

### Key Surface & Glass Tokens (`:root`)

- **Blur & Saturation**: `--lg-blur-strong: 30px`, `--lg-blur-medium: 20px`, `--lg-blur-light: 12px`, `--lg-saturate: 180%`.
- **Specular & Hairline Borders**: `--lg-hairline`, `--lg-hairline-dark`, `--lg-specular-top`, `--lg-inner-glow`.
- **Shadows**: `--lg-shadow-ambient`, `--lg-shadow-window`, `--lg-shadow-window-inactive`, `--lg-shadow-menu`.
- **Radii**: `--radius-window: 16px`, `--radius-dock: 24px`, `--radius-dock-icon: 22.37%`, `--radius-cc-panel: 20px`, `--radius-spotlight: 20px`, `--radius-capsule: 999px`.
- **Accents**: `--accent-blue` (`#007aff` light / `#0a84ff` dark), `--accent-purple`, `--accent-pink`, `--accent-red`, `--accent-orange`, `--accent-yellow`, `--accent-green`, `--accent-graphite`.
- **Traffic Lights**: `--tl-close: #ff5f57`, `--tl-min: #febc2e`, `--tl-zoom: #28c840`, `--tl-inactive: #d6d6d6`.

### Reusable Glass Utility Classes

- `.glass-menubar`, `.glass-dock`, `.glass-panel`, `.glass-sidebar`, `.glass-menu`, `.glass-spotlight`, `.glass-banner`, `.glass-pill`, `.glass-capsule`, `.glass-animating`.
- Typography helpers: `.text-label`, `.text-label-2`, `.text-label-3`.

## Typography (`src/styles/fonts.css`)

- External `fonts.loli.net` stylesheets were removed from `index.html`.
- `src/styles/fonts.css` imports `@fontsource-variable/inter` (local `.woff2` font files bundled into `dist/assets/`) and sets `--font-ui` to `-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Inter Variable', 'Inter', 'Segoe UI', 'Helvetica Neue', sans-serif`.

## Motion & Keyframes

Standard easing curves (`--ease-ios`, `--ease-out-strong`, `--ease-inout-strong`, `--ease-spring-bounce`) power animations including `dockLaunch`, `menuIn`, `bannerIn`, `bannerOut`, `ncSlideIn`, `widgetIn`, `spotlightIn`, `ccIn`, `switcherIn`, `hudIn`, `jiggle`, `poofPuff`, and `flashWhite`.
