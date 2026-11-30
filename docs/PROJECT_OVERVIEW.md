# Project Overview

## Introduction

**macOS 27 Simulator** (`macos27-simulator`) is a browser-based desktop environment simulation modeled after macOS 27's **Liquid Glass** visual language. It boots into a simulated macOS desktop inside `#root` and runs over 25 built-in applications, system overlays, a virtual file system, and responsive desktop/mobile layouts directly in the browser.

## Origin & Codebase Form

The simulator core originates from a compiled, reverse-engineered Vite/React 18/Zustand/Tailwind CSS/Lucide bundle (`src/runtime/macos27-runtime.js` and `src/runtime/macos27-runtime.css`), which retains source `code-path` annotations for 98 original TypeScript/TSX modules across `src/os/` and `src/apps/`.

During Phase 1 organization and PWA hardening, the repository was structured into:

- **`src/runtime/`**: Preserved desktop simulator JS and CSS bundle.
- **`src/components/`, `src/hooks/`, `src/config/`, `src/styles/`**: TypeScript + React PWA installation, offline detection, and local font integration.
- **`public/`**: Local wallpapers, album artwork, photo library images, audio tracks, sample videos, and PWA icon/screenshot assets.
- **`docs/`**: Technical documentation covering architecture, components, apps, styling, assets, state, and offline PWA behavior.

## Key Capabilities

- **Desktop Shell (`src/os/`)**: Boot screen, lock screen, menu bar, Dock with magnification, desktop icons, context menus, Spotlight search, Control Center, Notification Center, Mission Control, App Switcher (`Cmd+Tab`), HUD indicators, dialogs, and screenshot capture.
- **Window Management**: Multi-window stacking (`z-index`), dragging, edge/corner resizing, minimize, zoom, close traffic lights, and active/inactive shadow states.
- **Applications (`src/apps/`)**: Communication (Messages, Mail, FaceTime, Phone), Internet (Safari, Maps, Weather, Stocks), Media (Music, Photos, Podcasts, TV, Photo Booth, Voice Memos, QuickTime Player), Productivity (Calendar, Contacts, Notes, Reminders, Freeform, Stickies, TextEdit), System (System Settings, App Store, Activity Monitor, Terminal, Disk Utility), and Utilities (Calculator, Clock, Dictionary, Chess, Games, Home, News, Preview, Launchpad/Finder).
- **Offline-First PWA**: Local Inter Variable font, local media assets, `manifest.webmanifest`, Workbox precaching service worker, and native Chrome install prompt support.
