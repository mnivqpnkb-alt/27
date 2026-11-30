# Components

This document lists the UI components across both the modular `src/components/` PWA shell and the desktop OS components compiled inside `src/runtime/macos27-runtime.js`.

## Modular PWA Shell Components (`src/components/`)

| Component | File | Purpose |
|---|---|---|
| `PWAInstallPrompt` | `src/components/PWAInstallPrompt.tsx` | Renders a Liquid Glass install pill in browser mode. Triggers `beforeinstallprompt` on supported Chrome browsers, opens iOS/Android/Desktop instructions when native prompt cannot be triggered, and hides automatically when running in `standalone` mode. |
| `OfflineIndicator` | `src/components/OfflineIndicator.tsx` | Displays a non-intrusive top-center status pill (`Offline Mode — Running from local cache`) whenever `navigator.onLine` is `false`. |
| `PdfViewer` | `src/components/viewers/PdfViewer.tsx` | Locally bundled PDF.js multi-page canvas viewer with zoom, page navigation, text search, and fullscreen mode. |
| `HtmlSandboxViewer` | `src/components/viewers/HtmlSandboxViewer.tsx` | Sandboxed browser-like preview (`sandbox="allow-scripts"`, CSP meta, no `allow-same-origin`) and source toggle for uploaded `.html`/`.htm` files. |
| `UnsupportedFileViewer` | `src/components/viewers/UnsupportedFileViewer.tsx` | Displays filename, extension, byte size, honest unsupported notice, and download button for unrecognized binary files. |

## macOS 27 OS Shell Components (`src/os/components/` in Runtime)

Verified via `code-path` annotations inside `src/runtime/macos27-runtime.js`:

| Component | Runtime Module Path | Role |
|---|---|---|
| `MacOS` | `src/os/MacOS.tsx` | Top-level OS orchestrator coordinating boot, lock screen, desktop, windows, and overlays. |
| `BootScreen` | `src/os/components/BootScreen.tsx` | Startup screen before desktop reveal. |
| `LockScreen` | `src/os/components/LockScreen.tsx` | Lock screen overlay with clock, user avatar, and unlock interaction. |
| `Wallpaper` | `src/os/components/Wallpaper.tsx` | Renders the active desktop wallpaper (`/wallpaper-*.jpg`). |
| `Desktop` | `src/os/components/Desktop.tsx` | Desktop workspace surface, file/folder icons, selection marquee, and drop handling. |
| `MenuBar` | `src/os/components/MenuBar.tsx` | Fixed top 24px menu bar with Apple menu, active app menus, status items, Control Center trigger, and clock. |
| `Menu` | `src/os/components/Menu.tsx` | Dropdown menu popover renderer with keyboard shortcuts and separators. |
| `ContextMenu` | `src/os/components/ContextMenu.tsx` | Right-click contextual menus for desktop, Finder, and apps. |
| `Dock` | `src/os/components/Dock.tsx` | Bottom Liquid Glass application dock with running indicators, magnification, and trash. |
| `WindowManager` | `src/os/components/WindowManager.tsx` | Renders open application windows sorted by z-order. |
| `WindowFrame` | `src/os/components/WindowFrame.tsx` | Liquid Glass window chrome with close/minimize/zoom traffic lights, drag bar, and resize edges. |
| `AppIcon` | `src/os/components/AppIcon.tsx` | Application icon renderer used across Dock, Launchpad, Spotlight, and App Switcher. |
| `FileIcon` | `src/os/components/FileIcon.tsx` | Virtual filesystem file/folder icon renderer. |
| `Spotlight` | `src/os/components/Spotlight.tsx` | Global search overlay (`spotlightIn` animation) for apps, files, and quick actions. |
| `ControlCenter` | `src/os/components/ControlCenter.tsx` | System quick toggles (Wi-Fi, Bluetooth, AirDrop, Dark Mode, Display, Sound, Now Playing). |
| `NotificationCenter` | `src/os/components/NotificationCenter.tsx` | Slide-in right drawer with notifications and widgets. |
| `Widgets` | `src/os/components/Widgets.tsx` | Desktop / Notification Center widget cards. |
| `MissionControl` | `src/os/components/MissionControl.tsx` | Expose-style overview of open windows. |
| `AppSwitcher` | `src/os/components/AppSwitcher.tsx` | `Cmd+Tab` application switcher HUD. |
| `HUD` | `src/os/components/HUD.tsx` | Transient volume/brightness/system feedback HUD. |
| `Dialogs` | `src/os/components/Dialogs.tsx` | Modal system alert and confirmation dialogs. |
| `Screenshots` | `src/os/components/Screenshots.tsx` | Interactive screen capture overlay and preview banner. |
| `SiriPill` | `src/os/components/SiriPill.tsx` | Floating Siri/assistant visual pill overlay. |
