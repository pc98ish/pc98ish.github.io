# PC98ish

Smartphone-friendly PC-98 freeware player. Independent project; not affiliated with NEC or Bio_100%.

## Preview 0.1.27

- Catalog cards distinguish default software (light blue, 標準搭載) from manually registered software (amber, 手動登録), including saved default disks. Existing local data created without the automatic-install flag remains manual; no disks or saves are replaced.

## Preview 0.1.25

- 青海: pinch to zoom up to 4×, drag to pan, tap a tile to move the guest cursor to that screen position and click. Direct touch reads the verified original ZUMI.COM driver's coordinates without modifying guest memory, checks cursor position after relative motion, and does not click if unreachable. Pinch never triggers a click. Existing touchpad and right-click remain available.

- 青海 -その弐- (CHING25.LZH, Zumi, 1992) added as an approved original archive supplied by the user. The included README.DOC and UPMESS.DOC expressly permit redistribution; MOUSE.DOC permits redistribution of ZUMI.COM. Launch via START.BAT, mouse controls by default. Documentation identifies sound effects and graphics data, with no separate music assets identified.

- Reserve at least 4 CSS pixels (about half a text column) at both edges of the fullscreen player. In BASIC, ELKS and FreeDOS text mode, a short screen tap can move the visible cursor within its current line; stop if the guest cursor cannot be identified or does not follow the arrow. Pinch and drag do not trigger cursor movement.

- Direct digit and ASCII punctuation keys for BASIC and other text-mode programs, switchable with the existing PC-98 special/function keys. Pinch the guest display to zoom up to 4×, drag to pan, and tap 等倍 to reset. Screen mouse mode retains its original touch controls.

- Viper and GETS! added as original archives, with numeric-keypad mappings and verified startup/input. The archive catalog recognizes the linked collection’s PC-98 filenames for local imports, without marking unverified programs as publicly playable. NX93 and POY are first in the available Bio list. POY defaults to mouse mode with touch-drag on the guest screen. Bulk imports support up to 48 files while retaining the 128 MB total limit.

- First three original Bio_100% packages: SC100.LZH, TWINS110.LZH, STB120.LZH. All original archived files preserved; distribution terms checked against the manuals. The selected PC-98 versions have no BGM. TWINS launches the bundled CPU-opponent batch, and Sengoku TURB defaults to mouse controls. All three tested on the real WASM PC-98 engine.

- A single playable catalog: each title has only a Play button. Existing local copies/saves, reviewed hosted packages, and boot-confirmed built-ins are merged by ID. Unavailable historical candidates and diagnostics are hidden. Bio_100% titles come first, followed by other games, utilities and OS/programming tools. A first Play automatically prepares the file and boots the guest; background preparation shares the same in-flight operation. Existing records and saved disks are never replaced. Original reviewed archives remain byte-for-byte unchanged. The automatic packages include PC98ish’s original games and the verified Bio_100% archives. Additional historical archives require recorded redistribution/audio permissions.
- The sole additional catalog action is the local file picker at the bottom; single-file imports start automatically, and multi-file imports are merged into the same list. The archive browser remains available at `?archive=1`, but no debug, DOS-registration, or archive controls are displayed on the game list. Failed automatic downloads can be retried by pressing Play again.

- Native phone IME for committed ASCII input, with cursor, game, Enter, F1–F10 and other PC-98 special keys retained in text mode. Screen height follows the visible viewport.

- Migrate legacy default-muted settings once, preserving deliberate mute choices after migration. Settings have a fixed, always-accessible close button and an independently scrolling body.

- Game audio defaults ON, with Web Audio initialized from the launch gesture and retry on the next touch if the browser blocks autoplay. Quick audio control, volume, 26K/86 FM sound-board selection (restart required), an optional short key vibration, and a host audio test. Original boot-sector games include short non-musical speaker effects.
- Per-software control profiles: choose portrait/landscape independently of gamepad, QWERTY, mouse/touchpad or screen-only mode. Local preferences persist by program ID; optional screen mouse support, click-on-tap and sensitivity. A short mouse press is held for at least three guest frames; the guest may require its own mouse driver.
- Text-entry mode for BASIC, FreeDOS, ELKS and known utilities: portrait-first with the native smartphone keyboard (ASCII/JIS mapping, BASIC symbols, Ctrl, function and navigation keys). The explicit portrait/landscape button changes orientation independently from the input layout and requests orientation lock while fullscreen; unsupported browsers remain usable in their current orientation without sensor-triggered mode changes. Games retain their landscape controls.
- Games first: Bio_100% and related titles precede DOS utilities and OS tools. Seven known utility IDs include FD, FILMTN, VX, FTRAN, LHMTN, WD and AISOKU. Utility titles appear once a local or reviewed package is available. Optional F1–F10 and editing keys do not change the primary game controls.
- Catalog of historical PC-98 games (metadata and distribution/rights information only). Recognizes known archive names; selects a known or sole executable, and opens one imported game immediately. Multiple files are imported in a batch into the same catalog.
- Installable PWA with Android Chrome file share target; the service worker hands files to the app via local IndexedDB without sending them to a server. Desktop drag-and-drop and the file picker remain available. Android sharing still needs device testing.
- Standalone LZH/LHA/ZIP archive reader: browse paths and sizes, preview Shift-JIS/UTF-8 text or hex, save individual extracted files or a ZIP. Archives stay on-device and are decoded in a separate Worker (64 MB total, up to 512 files).
- Lower down arrow, unchanged landscape up/left/right positions, and reordered right-side keys with larger Enter and Space at the bottom.
- Landscape-first, full-viewport player with large left arrows, right-hand keys, and fullscreen on launch where supported. The guest runs in a Web Worker; force quit terminates it even when the guest loop stops responding.
- Two original, bootable PC-98 test games (Star Chase and Number Dash) built from assembly source with GNU binutils.
- Original responsive interface with a local library and game candidates (no protected assets or game files bundled).
- Touch arrows, Space, Z/X/C, Enter, Esc; multi-touch, keyboard, optional tilt control with neutral calibration/hysteresis.
- Import user-owned disk images, and flat DOS 8.3 LZH/ZIP archives (including a single enclosing folder) converted to a **data-only** PC-98 FAT12 floppy image. Archives automatically use the bundled minimal FreeDOS(98) boot floppy (GPL, corresponding source downloads included). Previously registered custom DOS boot disks remain usable; new launches otherwise use the bundled disk. The running guest never needs a network request.
- User files are stored in browser IndexedDB, not uploaded. Explicit **Save disk** in player settings stores the current imported virtual disk, including guest writes, for the next launch. It does not save CPU state, the boot disk, or other mounted disks; force quit never waits for saving.
- Names of historical games are catalog metadata only. One-tap downloads from hosted files and actual game artwork require verified permissions; only reviewed original archives are distributed; no separately fetched game music or screenshots are included.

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

### Jw_cad 1.57a (DOS/PC-98)
The unchanged user-supplied JWC157A.LZH contains a nested JW_CAD.LZH. At installation, all mandatory files in JW_CAD.DOC section 5 are copied to a 2HD data floppy without modifying them. Optional demonstration drawings and setup files remain in the original archive; they are not copied to the working disk, leaving space for small drawings. ZUMI.COM and its original license MOUSE.DOC are copied from the approved CHING25 package; the new JWCSTART.BAT starts the driver, then JW_CAD. Touch the CAD screen to position and click; hold briefly for right click or toggle the L/R tap mode. Pinch to zoom, drag to pan while zoomed; use the key button to switch to keyboard input. Save drawings to the working disk, then use the player's disk-save button to retain changes locally.
