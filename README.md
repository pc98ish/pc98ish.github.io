# PC98ish

Smartphone-friendly PC-98 freeware player. Independent project; not affiliated with NEC or Bio_100%.

## Preview 0.1.17

- Automatically save reviewed, project-hosted games to My Library on first access. Existing records and saved disk contents are not overwritten; deleting an auto-installed game opts that title out of future automatic installs. Original archives remain byte-for-byte unchanged. The first two automatic installs are PC98ish’s original games; historical archives require supplied files and recorded redistribution/audio permissions. Offline cache includes the app, engine and FreeDOS.

- Show three immediately playable built-in games just below My Library, fix the original Star Chase game on the emulated 286 CPU, and add five publisher-distribution links for historical freeware (separate user download).

- Native phone IME for committed ASCII input, with cursor, game, Enter, F1–F10 and other PC-98 special keys retained in text mode. Screen height follows the visible viewport.

- A single direct file-registration button above My games; install controls remain in the help section.

- Migrate legacy default-muted settings once, preserving deliberate mute choices after migration. Settings have a fixed, always-accessible close button and an independently scrolling body.

- Game audio defaults ON, with Web Audio initialized from the launch gesture and retry on the next touch if the browser blocks autoplay. Quick audio control, volume, 26K/86 FM sound-board selection (restart required), an optional short key vibration, and a host audio test. Original boot-sector games include short non-musical speaker effects.
- Per-software control profiles: choose portrait/landscape independently of gamepad, QWERTY, mouse/touchpad or screen-only mode. Local preferences persist by program ID; optional screen mouse support, click-on-tap and sensitivity. A short mouse press is held for at least three guest frames; the guest may require its own mouse driver.
- Text-entry mode for BASIC, FreeDOS, ELKS and known utilities: portrait-first with the native smartphone keyboard (ASCII/JIS mapping, BASIC symbols, Ctrl, function and navigation keys). The explicit portrait/landscape button changes orientation independently from the input layout and requests orientation lock while fullscreen; unsupported browsers remain usable in their current orientation without sensor-triggered mode changes. Games retain their landscape controls.
- Games first: Bio_100% and related titles precede DOS utilities and OS tools. Seven utility entries include FD, FILMTN, VX, FTRAN, LHMTN, WD and AISOKU. Utility binaries are user-import only. Optional F1–F10 and editing keys do not change the primary game controls.
- Catalog of 19 historical PC-98 games (metadata and distribution/rights information only). Recognizes known archive names; selects a known or sole executable, and opens one imported game immediately. Multiple files are registered in a batch.
- Installable PWA with Android Chrome file share target; the service worker hands files to the app via local IndexedDB without sending them to a server. Desktop drag-and-drop and the file picker remain available. Android sharing still needs device testing.
- Standalone LZH/LHA/ZIP archive reader: browse paths and sizes, preview Shift-JIS/UTF-8 text or hex, save individual extracted files or a ZIP. Archives stay on-device and are decoded in a separate Worker (64 MB total, up to 512 files).
- Lower down arrow, unchanged landscape up/left/right positions, and reordered right-side keys with larger Enter and Space at the bottom.
- Landscape-first, full-viewport player with large left arrows, right-hand keys, and fullscreen on launch where supported. The guest runs in a Web Worker; force quit terminates it even when the guest loop stops responding.
- Two original, bootable PC-98 test games (Star Chase and Number Dash) built from assembly source with GNU binutils.
- Original responsive interface with a local library and game candidates (no protected assets or game files bundled).
- Touch arrows, Space, Z/X/C, Enter, Esc; multi-touch, keyboard, optional tilt control with neutral calibration/hysteresis.
- Import user-owned disk images, and flat DOS 8.3 LZH/ZIP archives (including a single enclosing folder) converted to a **data-only** PC-98 FAT12 floppy image. Archives automatically use the bundled minimal FreeDOS(98) boot floppy (GPL, corresponding source downloads included). Manual 2HD import remains an optional fallback. The running guest never needs a network request.
- User files are stored in browser IndexedDB, not uploaded. Explicit **Save disk** in player settings stores the current imported virtual disk, including guest writes, for the next launch. It does not save CPU state, the boot disk, or other mounted disks; force quit never waits for saving.
- Names of historical games are catalog metadata only. One-tap downloads from hosted files and actual game artwork require verified permissions; no binaries, game audio or screenshots are fetched or distributed.
- The visible input-test screen is a generic control demonstration, not a game.

## Engine and publication

GitHub Actions builds the pinned MIT/BSD PC-98 Web / NP2 engine and bundles the original PC98ish UI. Third-party license notices are copied into the published site.
Set Settings → Pages → Source to GitHub Actions. Use the workflow “Publish PC98ish”. No backend or commercial ROM/MS-DOS is included; FreeDOS(98) is included under GPL.

This is an early preview: real-game compatibility, archive booting on actual phones, tilt orientation and audio timing require testing. Use the onscreen keys when sensors are not available.

## Games and preservation

We welcome contact from original authors and rights holders to discuss authorized listings, thumbnails, redistribution and convenient play. The emulator loads authorized bundled software and user-supplied game files.


### Adding approved original archives

1. Obtain the original archive from the rights holder or from the user's authorized files. Confirm unchanged redistribution is permitted for the exact version and included assets (including audio); preserve all files and license documents. Do not fetch protected music or unapproved archives.
2. Put that unchanged LZH/LHA/ZIP in `site/approved/`. Add its entry to `site/approved-packages.json`:
   `{"id":"example","title":"Example","type":"archive","path":"approved/example.lzh","size":12345,"sha256":"<64 lowercase hex digits>","command":"RUN.EXE","permission":"source and exact distribution conditions","audioRights":"verified audio status"}`.
3. Build checks the SHA-256, file size, usable FAT12 structure, and explicit executable. Test the actual title before publication. The browser fetches only project-hosted files listed in the manifest, verifies the hash, preserves the original archive and creates a local playable virtual disk. It does not download unlisted game files or start games automatically.
