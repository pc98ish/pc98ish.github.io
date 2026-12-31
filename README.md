# PC98ish

Smartphone-friendly PC-98 freeware player. Independent project; not affiliated with NEC or Bio_100%.

## Preview 0.1.88

- Two preinstalled standalone 68000 games. NEON PASS is an original X68000 road game. Steer with Left/Right, press Z to start and hold to accelerate. Nova Defense is a port of [Chris Collins' Amiga game](https://github.com/geekychris/amiga_games/tree/d4007962acdfb7e7dbb47ca96f07b39d37d339d0/nova_defense) (MIT, site/m68k/NOVA.txt). Move with Left/Right and press or hold Z to shoot. Both use GAME2 and new effect sounds.
- The player runs the two bundled flat programs with [Musashi](https://github.com/kstenerud/Musashi/tree/313ebf1bd9f4d0d93341eb5ce21fd8a119e9dbdd) (site/m68k/MUSASHI.txt) and a limited display and input bus. No firmware, guest OS or general disk support. These builds use a PC98ish frame protocol and cannot be installed directly on original hardware. See games/m68k/README.md.

## Preview 0.1.87

- Register and play MSX1 linear AB cartridges (.rom or .mx1, 8/16/32 KiB), original PC-6001 AB cartridges (.p6rom, 8/16 KiB) and single BASIC tapes (.p6, pages=2, CLOAD then RUN). Choose PC-6001 manually for ambiguous .rom files. GAME2 uses arrows and Z/X for joystick input. Experimental support excludes bank switching, disks and saving. No games added.
- MSX1 uses C-BIOS 0.29a (Debian cbios 0.29a-1.1). Rebuild the adapted shared Z80 and PC-6001 core with `python scripts/extract-p6.py /path/to/pc6001js` using [pc6001js](https://github.com/f-fix/pc6001js) at 0418c59939a36aa5dd762a7a4d347681066e8e92.
- [PC6001VX](https://github.com/eighttails/PC6001VX/tree/73f5574768a732e6a92db015fb29d8ea61937e64) supplies compatible_rom/basic60-v082 (unmodified BASICROM.60, corresponding basicrom.asm and LGPL in site/z80) and the Misaki Gothic font converted with bdf2cgrom -8. See the licenses page for notices.

## Preview 0.1.86

- Force quit in an installed per-game window stops the player and requests window closure. If the browser keeps the window open, show a restart button in the same scope. The explicit library button still returns to the catalog.

## Preview 0.1.85

- GAME2 and OMF sticks vibrate only when a touch engages a direction from neutral. Center taps, releases and changes between active directions stay silent.

## Preview 0.1.84

- Load matching built-in definitions across upgrades so older offline caches cannot reject the new Apple II catalog. Retry a failed catalog fetch in the background and when connectivity returns, preserving local disks.

## Preview 0.1.83

- Show matching pixel badges for PC-98, PC/AT and Apple II library titles. The badge uses the saved engine when available and the launch definition or archive name before installation.

## Preview 0.1.82

- Three original Apple II boot disks in the standard catalog, with GAME2 and the usual per-title shortcuts. BLOCKS 98 matches colors in rows and columns, ORBIT TAIL collects stars on a wrapping field, PRISM BREAK clears tiles with a paddle. Apple II titles carry a small apple in the list, including local imports.
- Source in games/apple2. Run sh games/apple2/build.sh with cc65 2.19 and Python 3 to regenerate the disks. No third-party game, audio or firmware is included. The boot check exercises keyboard input on the emulated CPU and generates thumbnails from graphics memory.

## Preview 0.1.81

- Register one bootable 140 KiB Apple II disk per title through the usual manual import, drop or share flow. The enhanced IIe worker uses DOS sector order for .dsk and .do, ProDOS order for .po. Rename ProDOS-order .dsk files to .po. Use the existing Play, virtual disk save and local shortcut controls. Arrow keys also drive paddles, Z and X drive buttons. Multiple drives, hard disks, WOZ and archived Apple images are outside this preview.
- On first Apple II launch the browser downloads three pinned apple2js data files from raw.githubusercontent.com, verifies SHA-256 and caches the firmware locally. No game or disk is sent. The PC98ish bundle includes neither firmware nor Apple II games. The recognized Game Boy Tetris DOS 3.3 disk uses GAME2 by default with left/right, down or Space to drop, Z/X to rotate.
- Rebuild the checked-in worker with `bash scripts/build-apple2.sh` using Git, GNU sed, Node and npm. The script pins apple2js, its cpu6502 submodule and esbuild. Check the worker for empty firmware buffers before committing.
- For a local smoke test run `python -m http.server 8712 --bind 127.0.0.1 --directory site` and in another shell run `python scripts/apple2-check.py http://127.0.0.1:8712/` with Python Playwright and /usr/bin/chromium. The test uses a temporary browser profile and a synthetic boot sector. Generated standard library files are optional for this check.

## Preview 0.1.80

- Add GAME2, the general action-game arcade layout: the OMF eight-way lever sends arrow keys (two simultaneously on diagonals) and the two round buttons send Z/X, with the rectangular button sending Space. ESC/Enter and the emergency KEY switch remain. Use the short menu names Game1, GAME2, OMF, KEY, PAD, none in quick controls and per-title settings. Preserve the historic `game2` storage ID for OMF and use `arcade` for the new mode; saved profiles and standard catalog defaults are unchanged.

## Preview 0.1.79

- Stop automatically requesting browser fullscreen on game startup, first input and portrait/landscape switching, avoiding the Android/browser fullscreen exit hint during normal play. Installed standalone display remains unchanged. Rotate with native orientation lock where supported, otherwise use the existing virtual orientation layout. Explicit Fullscreen remains available; the browser can still show its system-controlled hint when the button is pressed. Browser tabs may retain their address bar. No game, controls, data or analytics changes.

## Preview 0.1.78

- Replace opt-in GA4 with a lightweight GoatCounter aggregate counter. Once an owner-controlled `COUNTER_SITE` is configured in `site/analytics-config.js`, browser page visits and public software launch/install actions count automatically without cookies, user IDs, referrers, or third-party scripts. The footer offers opt-out and honors previous explicit opt-outs, DNT and GPC. Each request bypasses session grouping (no_session); also disable Sessions in GoatCounter Settings > Data collection and keep the dashboard private. Manual registrations, share imports and installed standalone use remain excluded. No emulator or data changes.

## Preview 0.1.77

- Configure the PC98ish GA4 web measurement ID. Collection remains opt-in, online browser sessions only, with the same privacy exclusions and per-software events. No engine, catalog, registration or save data changes.

## Preview 0.1.76

- Optional GA4 access statistics are disabled until a valid measurement ID is configured in `site/analytics-config.js`. A small seven-language consent control allows users to opt in/out; manual registrations and standalone apps are excluded. Available events: `page_view`, `software_launch`, `install_request`, and detectable `install_success` (browser support varies). The public software identifier is recorded as `software_id`; no file names, archives or saves are sent. Turn off Enhanced Measurement in the GA web stream and register an event-scoped custom dimension for `software_id` before enabling. Counts cover consenting, online browser sessions only. Long-press the header icon on touch devices or double-click it on desktop to open the private Google Analytics dashboard; Google account permissions control access.

## Preview 0.1.75

- Manual shortcut installation no longer requires an exact service worker release or a page reload. Compatible active workers (0.1.74 onward) can install immediately; otherwise the app automatically retries registration and waits up to two minutes, with cancellable, phase-specific progress and elapsed seconds. Icon conversion/write failures fall back to the shared icon. No registered files or saved disks are changed.

## Preview 0.1.74

- Local game shortcuts now expose full-bleed maskable icons at 192 and 512 pixels, matching standard shortcuts and avoiding Android launcher white insets. Existing cached thumbnails also work through the maskable routes, with no registration or disk changes.

## Preview 0.1.73

- Manual registrations now support the same long-press install menu as the standard library. Local-only shortcuts have separate manifest IDs, a per-title icon from the saved screenshot when available, and a local virtual launch route. The title/icon metadata stays in device Cache Storage; neither registered archives nor disk saves are uploaded. Sharing is disabled for private registrations. Browser and OS installation support still varies.

## Preview 0.1.72

- Localized library, controls, registration, archive viewer and shortcut setup in Japanese, English, French, Spanish, Portuguese, Korean and Simplified Chinese. Browser language is the default; unsupported languages fall back to English. The library language selector saves a manual preference or restores browser detection. Translations are included in the offline assets; guest software, titles and local files are not translated or modified.

## Preview 0.1.71

- FreeDOS workstation installs EL_BASIC, FD and CALPET in memory from unchanged, checksum-pinned original archives. B: remains the separate folder-backed data disk. EL_BASIC is a command-line compiler and runner, not an interactive BASIC prompt.
- KEY selector: Game1 (Normal), Game2 (OMF), Key, Pad and no on-screen controls. Desktop FreeDOS defaults to no controls; Ching keeps direct mouse and hides the host cursor only over the guest screen.

## Preview 0.1.70

- Always display the FreeDOS B: working folder name and permission status in the player header; tap it to open the folder settings. The browser does not expose the absolute host filesystem path. No changes to other games' headers.

## Preview 0.1.69

- Standalone FreeDOS(98) workstation boot disk with pinned BSD-3-Clause VZ Editor 1.6, numbered DOS menu and separate FAT12 B: working disk. Permit explicit browser folder access using the existing conflict-safe sync mechanism. Work files are ASCII DOS 8.3 root files, limited to 2HD capacity; no host deletes, no arbitrary NTFS access, and no overwrite of externally changed files. The original game boot disk stays unchanged. EL_BASIC and FD await original archives and redistribution review.

## Preview 0.1.68

- For 青海 (Ching), hide the desktop crosshair only over the visible game image when the verified guest cursor is also in view. Restore it in letterbox margins, on pointer exit, lost focus, restart or loss of guest cursor state. Preserve the crosshair on the separate touchpad and all other games.

## Preview 0.1.67

- Click or tap a catalog thumbnail to launch the same title as Play, including manually registered titles. Native button keyboard activation is supported. For published shortcuts, preserve long press / right click for installation and sharing, without launching on release.

## Preview 0.1.66

- Synchronize desktop mouse positions in 青海 (Ching) with the verified Zumi guest cursor instead of accumulating host movement deltas. Clamp hover to the guest bounds, re-align when the mouse returns inside, and execute clicks only after the guest cursor reaches the target. Preserve touch gestures, relative touchpad operation and all other titles.

## Preview 0.1.65

- Add Share and Copy URL to the standard title long-press menu. Use the stable public launch URL (not install mode), Android's native share sheet when available, and a selectable URL fallback. Preserve Play, per-game settings and installation behavior.

## Preview 0.1.64

- Store standard control mode and orientation in approved-packages.json, including mouse mode for FLIXX. Add per-title settings next to Play. Save device overrides by stable ID for both catalog and installed-app launches; migrate old auto-filled defaults without replacing non-default choices. Preserve saved disks, game entries, sound settings and shortcut behavior.

## Preview 0.1.63

- Open the per-game installation menu by long-pressing 遊ぶ, even without a thumbnail. Ordinary taps and keyboard activation still play; suppress the long-press release click. Indicate when the published launcher uses the shared icon instead of a dedicated icon. No change to saved thumbnails, game data, catalog, or sound.

## Preview 0.1.62

- Preserve long-press → インストール for per-game shortcuts. Capture Chrome's installation event before the manifest is loaded, retain the native confirmation button when available, and replace the explanatory page with a compact launcher and explicit fallback help only on request. No catalog or sound settings changed.

## Preview 0.1.61

- Recognize the installed One Must Fall: 2097 archive `omf2097.zip` as PC/AT, choose `OMF.EXE` automatically, and use the dedicated arcade controls. Standard catalog visibility remains controlled only by approved-packages.json; no game archive or publication flag is added by this change.

## Preview 0.1.60

- OMF arcade-style controls: draggable eight-way ball-top lever, centered dead zone, release on focus loss/rotation, and two large round labeled attack buttons. Other games and the emergency keyboard retain their original layout.

## Preview 0.1.59

- One Must Fall: 2097: dedicated eight-direction keypad, labeled punch (Enter), kick (right Shift), menu, confirm and pause (P). Detect legacy local registrations without changing catalog or saved guest settings. The standard game controls and emergency keyboard are unchanged. User confirmed music and startup in all OMF sound modes except Pro Audio Spectrum on 0.1.58.

## Preview 0.1.58

- Enable Sound Blaster 16 and Gravis UltraSound together for PC/AT DOSBox sessions (separate I/O, IRQ and DMA). Upgrade previously imported bundles in memory without changing stored files, guest settings, or startup commands. Pro Audio Spectrum and individual game compatibility remain unverified.

## Preview 0.1.57

- Single maintained standard catalog: [site/approved-packages.json](site/approved-packages.json). Built-in startup definitions and boot-test fixtures do not decide visibility. Remove Micro E-Forest, Star Chase and Number Dash from the published catalog while keeping existing local saves. See [catalog management](docs/CATALOG.md) and [development rules](AGENTS.md).

## Preview 0.1.56

- Make the validated standard catalog authoritative for automatically downloaded titles. Hide removed catalog entries without deleting stored games or save data, and keep the last validated list for offline use. Manual registrations remain independent.

## Preview 0.1.55

- Bound startup storage and manifest waits, show a recovery message, allow session-only use when persistent storage is unavailable, and tolerate older embedded browser APIs.

## Preview 0.1.54

- Packages marked publish:false remain in the repository for review but are excluded from automatic registration and the deployed Pages archive directory. Existing on-device registrations stay intact.

- Distinguish DOS program graphics files with the .IMG extension from actual disk images in local archive import. Retain disk-only archive support.

## Preview 0.1.53

- Recognize local TP100, N3_011, TETO and Bomberman_DOS_EN archives. Preserve half-width kana in PC-98 FAT12 filenames and Dyna Blaster GFX directory in PC/AT bundles. No original game files are hosted.

## Preview 0.1.52

- Keep the entire player within measured visible viewport bounds in browser tabs and installed apps, including fullscreen orientation transitions. Recheck dimensions as Android browser UI settles and apply the same bounds to virtual rotation and every control mode.

## Preview 0.1.51

- Jw_cad: optional real directory selected via File System Access API; stable FAT12 snapshots automatically export root-level DOS 8.3 JWC/DXF/JWK drawing files, with an IndexedDB recovery disk, manual sync and final sync on return to the list. Existing distinct external content is never overwritten; new external drawing names import on next launch. No deletes or network transmission. Unsupported browsers keep the existing disk save.

## Preview 0.1.50

- Update browser page title to the current software; return from a dedicated installed game URL to the main catalog. Simplify the native keyboard supplement by removing the redundant digits row, reducing the SPACE row, and compacting controls while the phone IME is active.

## Preview 0.1.49

- 標準搭載ソフトのサムネイル（またはタイトル）を長押し・右クリックすると、ゲーム専用のホーム画面追加メニューを開きます。個別のPWAとして追加すると一覧を経由せず起動し、対応ブラウザではアドレスバーなしの独立ウィンドウで表示します。ゲームのアイコンは既存のサムネイルから黒い外周余白を取り除き、正方形いっぱいに拡大します。各ゲームの専用URL範囲にプレイヤーを置き、インストールの確認画面を呼べる場合はページ内ボタンから直接表示します。単なるブラウザショートカットでは最初のゲーム操作で全画面表示を試みます。画面方向ボタンは選択した表示方向を保ち、端末の回転ロックが利用できない場合もプレイヤー内の90度回転で切り替えます。タッチやマウス入力も同じ向きに変換します。iOS/iPadOSはSafariの共有メニュー、macOSはSafariのDockへの追加も利用できます。手動登録のみのソフトは対象外です。

- Refresh the PC98ish icon with a compact centered VX-inspired computer, four clear grille slots, ivory floppy drive faceplates, keyboard, and more legible bitmap text; version the icon, manifest, page assets, and offline cache together. Online page loads revalidate without clearing local registrations.

- Experimental PC/AT DOS archive support via pinned js-dos emulators 8.5.3 in an isolated worker, with common on-screen controls, audio and local disk saves. FINAT100 is recognized as a separate local-only PC/AT title; no privately supplied game archive is included. Unknown PC/AT LZH/ZIP files can be imported by choosing the PC/AT registration mode. PC/AT disk images and PC-98-only hardware settings are not supported by the new backend.

- Fix registration editor layout on narrow mobile screens: compact close and action buttons, normal horizontal game names, and no blank status gap.

- Folmura-1 GrandPrix '92 (F1GP083.LZH) added as an unchanged user-supplied archive, with numeric keypad direction mapping and startup/drive checks. KANIMISO is recognized for local import; its original archive includes copyrighted BGM and is not part of the hosted packages.

- Separate catalog editing dialog for new file registration and manually registered disks with explicit confirmation before deletion of a disk and its saved data. Default packages are shown again after local registration is removed. Other titles and profiles are unchanged.
- Refresh catalog and thumbnail manifests on network access even if the application version is unchanged, with offline fallback.

## Preview 0.1.28

- Small actual-emulator thumbnails for default software are generated by CI from successful boot/gameplay tests and cached for offline use. Manually imported software gets a separate local-only thumbnail after its first usable startup screen; no automatic guest launch, uploads, or changes to disk saves.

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

- Game audio defaults ON, with Web Audio initialized from the launch gesture and retry on the next touch if the browser blocks autoplay. Quick audio control, volume, 26K/86 FM sound-board selection (restart required), a clearly labelled per-game vibration ON/OFF switch, and a host audio test. Original boot-sector games include short non-musical speaker effects.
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

