# Applications

All applications in macOS 27 Simulator live in the compiled runtime (`src/runtime/macos27-runtime.js`) under `src/apps/` and are launched via Dock, Spotlight, Launchpad, Finder, or quick actions.

## Finder & Shell Launchers (`src/apps/finder/`)

- **Finder** (`finder`): Multi-view file browser (`Finder.tsx`, `Sidebar.tsx`, `Toolbar.tsx`, `Chrome.tsx`, `SpecialViews.tsx`, `views.tsx`, `panels.tsx`, `bits.tsx`) backed by the persistent `macos27:fs` virtual filesystem.
- **Launchpad / Apps** (`launchpad`): Fullscreen application launcher grid (`Launchpad.tsx`).

## Communication (`src/apps/communication/`)

- **Messages** (`messages`, `MessagesApp.tsx`): Conversation threads with seeded contacts and message composition.
- **Mail** (`mail`, `MailApp.tsx`, `Compose.tsx`): Mailbox folders (Inbox, VIP, Flagged, Drafts, Sent, Junk, Trash, Archive) and compose sheet.
- **FaceTime** (`facetime`, `FaceTimeApp.tsx`): Video/audio call interface using shared communication UI (`shared/ui.tsx`).
- **Phone** (`phone`, `PhoneApp.tsx`): Recents, keypad, and voicemail tabs.

## Internet (`src/apps/internet/`)

- **Safari** (`safari`, `SafariApp.tsx`): Tab strip, address bar, bookmarks sidebar, favorites bar, downloads popover, find bar, tab overview, reader view, and built-in simulated sites (`AppleSite`, `WikiSite`, `GitHubSite`, `HNSite`, `SearchResults`, `HistoryView`, `ReaderArticleView`).
- **Weather** (`weather`, `WeatherApp.tsx`, `SkyCanvas.tsx`): Animated sky canvas with city weather; queries Open-Meteo when online.
- **Maps** (`maps`, `MapsApp.tsx`): City presets, favorites, search/routing via OpenStreetMap Nominatim & OSRM when online.
- **Stocks** (`stocks`, `StocksApp.tsx`): Watchlist and interactive market chart simulation.

## Media (`src/apps/media/`)

- **Music** (`music`, `MusicApp.tsx`): Playlists, albums, and audio playback using local `/track-1.mp3`–`/track-4.mp3` and `/cover-1.jpg`–`/cover-4.jpg`.
- **Photos** (`photos`, `PhotosApp.tsx`): Photo library (`/photo-1.jpg`–`/photo-8.jpg`), favorites, trash, and non-destructive adjustments (contrast, saturation, warmth, rotation, crop).
- **Podcasts** (`podcasts`, `PodcastsApp.tsx`): Episode browser using `/podcast-cover.jpg` and `/cover-1.jpg`.
- **TV** (`tv`, `TVApp.tsx`): Catalog browser and local video playback (`/video-1.mp4`, `/video-2.mp4`).
- **QuickTime Player** (`quicktime`, `QuickTimeApp.tsx`): Local media player.
- **Photo Booth** (`photobooth`, `PhotoBoothApp.tsx`): Camera/filter capture interface.
- **Voice Memos** (`voicememos`, `VoiceMemosApp.tsx`): Audio recording and playback UI.

## Productivity (`src/apps/productivity/`)

- **Calendar** (`calendar`, `CalendarApp.tsx`, `CalendarViews.tsx`): Day/week/month/year event views.
- **Contacts** (`contacts`, `ContactsApp.tsx`): Address book with group filtering.
- **Notes** (`notes`, `NotesApp.tsx`): Rich note organizer and quick notes.
- **Reminders** (`reminders`, `RemindersApp.tsx`): Lists (Personal, Travel, Groceries, Work) and task completion.
- **Freeform** (`freeform`, `FreeformApp.tsx`): Infinite canvas boards (`macOS 27 Brainstorm`, `Tahoe Trip`).
- **Stickies** (`stickies`, `StickiesApp.tsx`): Floating desktop sticky notes.
- **TextEdit** (`textedit`, `TextEditApp.tsx`): Plain/rich text document editor.

## System (`src/apps/system/`)

- **System Settings** (`settings`, `SettingsApp.tsx`): Multi-pane preferences (`panes-general.tsx`, `panes-prefs.tsx`, `panes-connectivity.tsx`, `panes-system.tsx`) controlling theme, accent color, wallpaper, Dock, and system state.
- **App Store** (`appstore`, `AppStoreApp.tsx`): Simulated app catalog (`Nova Writer`, `PixelForge`, `Tempo`, `Lumen`, `Orbit Mail`, `Deepfield`).
- **Activity Monitor** (`activitymonitor`, `ActivityMonitorApp.tsx`): CPU/Memory/Energy/Disk/Network process telemetry simulation.
- **Terminal** (`terminal`, `TerminalApp.tsx`): Interactive shell supporting virtual filesystem commands and multiple color profiles (`Basic`, `Pro`, `Homebrew`, `Ocean`, `Solarized Light`, `Novel`).
- **Disk Utility** (`diskutility`, `DiskUtilityApp.tsx`): Storage volume inspection simulation.

## Utilities (`src/apps/utilities/`)

- **Calculator** (`calculator`, `CalculatorApp.tsx`): Standard/scientific calculator and unit converter (Currency, Length, Mass, Temperature, Speed).
- **Clock** (`clock`, `ClockApp.tsx`): World clock, alarms, stopwatch, and timer.
- **Dictionary** (`dictionary`, `DictionaryApp.tsx`): Built-in offline local word database (`source: "local"`) with optional live lookup via `api.dictionaryapi.dev`.
- **Chess** (`chess`, `ChessApp.tsx`): Interactive chess board.
- **Games** (`games`, `GamesApp.tsx`): Built-in mini-games (`Nebula Drift`, `Emberfall Tactics`, `Puzzle Grove`, `Starforge TD`, `Midnight Kart`, `Aqua Depths`).
- **Home** (`home`, `HomeApp.tsx`): Smart home scenes and room accessories.
- **News** (`news`, `NewsApp.tsx`): Simulated news feed.
- **Preview** (`preview`, `PreviewApp.tsx`): Image and document viewer.
