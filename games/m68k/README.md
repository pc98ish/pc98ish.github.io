# Standalone 68000 games

From the repository root, run `bash games/m68k/build.sh` with Debian trixie's gcc-14-m68k-linux-gnu and binutils-m68k-linux-gnu. The two flat images in site/bundled are checked in for Pages. The CPU can be rebuilt separately with Zig 0.13, a host C compiler and `bash games/m68k/cpu.sh /path/to/Musashi` at commit 313ebf1bd9f4d0d93341eb5ce21fd8a119e9dbdd. Run `node tests/m68k.test.mjs` to verify all three outputs.

PC98ish loads code at 0x10000 with zeroed RAM and a supervisor stack. A long write to 0x200 signals a complete frame and optional sound effects. Interrupts, OS calls and hardware timing are outside this implementation. The worker targets 50 frames/sec. These are project-specific binaries, not Human68k X or Amiga Hunk files.

- NEON PASS uses the X68000 PPI joystick port, graphics palette and the first 256x256 16-colour graphics page. Your score affects traffic speed. Pass cars without contact. Three hits end a run.
- Nova Defense uses Amiga JOY1DAT and CIA fire input, four 320x256 bitplanes and OCS colour registers. The game and drawing routines under nova/ are from Chris Collins' amiga_games d4007962acdfb7e7dbb47ca96f07b39d37d339d0 under MIT (site/m68k/NOVA.txt). The port replaces the OS, input and audio layers, changes prompts and adds held fire. No external game or soundtrack assets are required.
