/*
MIT License

Copyright (c) 2026 -ffix

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
Adapted for PC98ish. See scripts/extract-p6.py.
*/
class MemoryMapper {
  constructor() {
    this.basicRom = new Uint8Array(0x4000).fill(0xFF);
    this.cgRom = new Uint8Array(0x1000).fill(0x00);
    this.baseRam = new Uint8Array(0x4000);
    this.extRam = new Uint8Array(0x4000);
    this.cartRam = new Uint8Array(0x2000);
    this.initRam();
    this.openBus = new Uint8Array(0x2000).fill(0xFF);
    this.cartRom = null;
    this.extBasicRom = null;
    this.extRom = null;
    this.mode = "mode2";
    this.vramSeq = 1;
    this.cartReg = 0;
    this.cgMapped = false;
    this.readPages = new Array(8);
    this.writePages = new Array(8);
    this.writable = new Uint8Array(8);
    this.updateMap();
  }
  initRam() {
    for (let i = 0; i < 0x4000; i++) {
      const pat = (i & 2) ? 0xFF : 0x00;
      this.baseRam[i] = pat;
      this.extRam[i] = pat;
      if (i < 0x2000) this.cartRam[i] = pat;
    }
  }
  reset() { this.cartReg = 0; this.cgMapped = false; this.updateMap(); }
  // Warrior's Cartridge decodes only the low four bank bits.
  setCartReg(val) { this.cartReg = val & 0x0F; this.updateMap(); }
  setCgMapped(on) { this.cgMapped = !!on; }
  padPage(slice) {
    if (slice.length >= 0x2000) return slice;
    const p = new Uint8Array(0x2000).fill(0xFF);
    p.set(slice);
    return p;
  }
  normalizedMode() {
    return (this.mode === "16" || this.mode === "16k") ? "mode1"
         : ((this.mode === "32" || this.mode === "32k") ? "mode2" : this.mode);
  }
  isExtRomActive() {
    const m = this.normalizedMode();
    if (m === "warrior") return false;
    if (!this.extRom || this.extRom.length === 0) return false;
    const is16k = (m === "mode1" || m === "mode3");
    if (this.extRom.length > (is16k ? 0x6000 : 0x2000)) return false;
    if (m === "mode3" || m === "mode4") {
      return !!(this.extBasicRom && this.extBasicRom.length > 0 && this.extBasicRom.length <= 0x2000);
    }
    return !this.cartRom || this.cartRom.length <= 0x2000;
  }
  updateMap() {
    const m = this.normalizedMode();
    const useExtBasic = (m === "mode3" || m === "mode4");
    const activeRom = useExtBasic ? this.extBasicRom : this.cartRom;
    const extRomOn = this.isExtRomActive();
    this.readPages[0] = this.basicRom.subarray(0x0000, 0x2000);
    this.readPages[1] = this.basicRom.subarray(0x2000, 0x4000);
    this.writable[0] = 0; this.writable[1] = 0;
    if (activeRom && activeRom.length > 0) {
      if (!useExtBasic && (m === "warrior" || activeRom.length > 0x4000)) {
        // Warrior's Cartridge exposes sixteen 8 KB banks at 0x4000-0x5FFF.
        // The register is four bits wide; do not let upper data bits select banks.
        const banks = Math.max(1, Math.min(16, activeRom.length >>> 13));
        const bank = (this.cartReg & 0x0F) % banks;
        const off = bank << 13;
        this.readPages[2] = this.padPage(activeRom.subarray(off, Math.min(activeRom.length, off + 0x2000)));
        this.writable[2] = 0;
        this.readPages[3] = this.cartRam;
        this.writePages[3] = this.cartRam;
        this.writable[3] = 1;
      } else {
        this.readPages[2] = this.padPage(activeRom.subarray(0, Math.min(0x2000, activeRom.length)));
        this.readPages[3] = activeRom.length > 0x2000
          ? this.padPage(activeRom.subarray(0x2000, Math.min(0x4000, activeRom.length)))
          : (extRomOn ? this.padPage(this.extRom.subarray(0, Math.min(0x2000, this.extRom.length))) : this.openBus);
        this.writable[2] = 0; this.writable[3] = 0;
      }
    } else {
      this.readPages[2] = this.openBus;
      if (m === "warrior") {
        this.readPages[3] = this.cartRam;
        this.writePages[3] = this.cartRam;
        this.writable[2] = 0; this.writable[3] = 1;
      } else {
        this.readPages[3] = extRomOn ? this.padPage(this.extRom.subarray(0, Math.min(0x2000, this.extRom.length))) : this.openBus;
        this.writable[2] = 0; this.writable[3] = 0;
      }
    }
    const hasExtRam = (m === "mode2" || m === "mode4" || m === "warrior");
    if (hasExtRam) {
      this.readPages[4] = this.extRam.subarray(0x0000, 0x2000);
      this.writePages[4] = this.extRam.subarray(0x0000, 0x2000);
      this.readPages[5] = this.extRam.subarray(0x2000, 0x4000);
      this.writePages[5] = this.extRam.subarray(0x2000, 0x4000);
      this.writable[4] = 1; this.writable[5] = 1;
    } else if (extRomOn && this.extRom.length > 0x2000) {
      this.readPages[4] = this.padPage(this.extRom.subarray(0x2000, Math.min(0x4000, this.extRom.length)));
      this.readPages[5] = this.extRom.length > 0x4000
        ? this.padPage(this.extRom.subarray(0x4000, Math.min(0x6000, this.extRom.length)))
        : this.openBus;
      this.writable[4] = 0; this.writable[5] = 0;
    } else {
      this.readPages[4] = this.openBus;
      this.readPages[5] = this.openBus;
      this.writable[4] = 0; this.writable[5] = 0;
    }
    this.readPages[6] = this.baseRam.subarray(0x0000, 0x2000);
    this.writePages[6] = this.baseRam.subarray(0x0000, 0x2000);
    this.readPages[7] = this.baseRam.subarray(0x2000, 0x4000);
    this.writePages[7] = this.baseRam.subarray(0x2000, 0x4000);
    this.writable[6] = 1; this.writable[7] = 1;
  }
  read(addr) {
    // CGROM overlays only 0x6000-0x6FFF. 0x7000-0x7FFF remains
    // ordinary Warrior's Cartridge RAM and must stay readable.
    if (this.cgMapped && (addr & 0xF000) === 0x6000) return this.cgRom[addr & 0x0FFF];
    return this.readPages[addr >>> 13][addr & 0x1FFF];
  }
  write(addr, val) {
    // Do not let the 4 KB CGROM overlay suppress writes to 0x7000-0x7FFF.
    if (this.cgMapped && (addr & 0xF000) === 0x6000) return;
    const s = addr >>> 13;
    if (this.writable[s]) {
      this.writePages[s][addr & 0x1FFF] = val;
      if (s >= 4) this.vramSeq++;
    }
  }
}

/* 2. RASTER-ACCURATE MC6847 VDG RENDERER (RGB, RGB+NTSC A-D, COMPOSITE NTSC A-D, MONO) */
class VDG {
  constructor(mem, canvas) {
    this.mem=mem;
    this.W=320; this.H=216;
    this.buf32=new Uint32Array(this.W*this.H);
    this.portB0 = 0;
    this.dispMode = "ntscA";
    this.filterMode = "off";
    this.burst = "heavy";
    this.isPal = false;
    this.selectionOverlay = null;
    this.suppressSelectionOverlay = false;
    this._lastResSmall = false;
    this.PAL = [
      0xFF10D810, 0xFF10E8E8, 0xFFE82828, 0xFF2020E8,
      0xFFE8E8E8, 0xFFE8D810, 0xFFE828D8, 0xFF1078F0,
      0xFF080808, 0xFF083808, 0xFF082038
    ];
    this.M5_FONT = new Uint8Array([
      0x3E,0x41,0x5D,0x55,0x1E, 0x7E,0x11,0x11,0x11,0x7E, 0x7F,0x49,0x49,0x49,0x36, 0x3E,0x41,0x41,0x41,0x22,
      0x7F,0x41,0x41,0x41,0x3E, 0x7F,0x49,0x49,0x49,0x41, 0x7F,0x09,0x09,0x09,0x01, 0x3E,0x41,0x49,0x49,0x7A,
      0x7F,0x08,0x08,0x08,0x7F, 0x00,0x41,0x7F,0x41,0x00, 0x20,0x40,0x41,0x3F,0x01, 0x7F,0x08,0x14,0x22,0x41,
      0x7F,0x40,0x40,0x40,0x40, 0x7F,0x02,0x0C,0x02,0x7F, 0x7F,0x04,0x08,0x10,0x7F, 0x3E,0x41,0x41,0x41,0x3E,
      0x7F,0x09,0x09,0x09,0x06, 0x3E,0x41,0x51,0x21,0x5E, 0x7F,0x09,0x19,0x29,0x46, 0x26,0x49,0x49,0x49,0x32,
      0x01,0x01,0x7F,0x01,0x01, 0x3F,0x40,0x40,0x40,0x3F, 0x1F,0x20,0x40,0x20,0x1F, 0x3F,0x40,0x38,0x40,0x3F,
      0x63,0x14,0x08,0x14,0x63, 0x07,0x08,0x70,0x08,0x07, 0x61,0x51,0x49,0x45,0x43, 0x00,0x7F,0x41,0x41,0x00,
      0x02,0x04,0x08,0x10,0x20, 0x00,0x41,0x41,0x7F,0x00, 0x04,0x02,0x01,0x02,0x04, 0x40,0x40,0x40,0x40,0x40,
      0x00,0x00,0x00,0x00,0x00, 0x00,0x00,0x5F,0x00,0x00, 0x00,0x07,0x00,0x07,0x00, 0x14,0x7F,0x14,0x7F,0x14,
      0x24,0x2A,0x7F,0x2A,0x12, 0x23,0x13,0x08,0x64,0x62, 0x36,0x49,0x55,0x22,0x50, 0x00,0x05,0x03,0x00,0x00,
      0x00,0x1C,0x22,0x41,0x00, 0x00,0x41,0x22,0x1C,0x00, 0x2A,0x1C,0x7F,0x1C,0x2A, 0x08,0x08,0x3E,0x08,0x08,
      0x00,0x50,0x30,0x00,0x00, 0x08,0x08,0x08,0x08,0x08, 0x00,0x60,0x60,0x00,0x00, 0x20,0x10,0x08,0x04,0x02,
      0x3E,0x51,0x49,0x45,0x3E, 0x00,0x42,0x7F,0x40,0x00, 0x42,0x61,0x51,0x49,0x46, 0x21,0x41,0x45,0x4B,0x31,
      0x18,0x14,0x12,0x7F,0x10, 0x27,0x45,0x45,0x45,0x39, 0x3C,0x4A,0x49,0x49,0x30, 0x01,0x71,0x09,0x05,0x03,
      0x36,0x49,0x49,0x49,0x36, 0x06,0x49,0x49,0x29,0x1E, 0x00,0x36,0x36,0x00,0x00, 0x00,0x56,0x36,0x00,0x00,
      0x08,0x14,0x22,0x41,0x00, 0x14,0x14,0x14,0x14,0x14, 0x00,0x41,0x22,0x14,0x08, 0x02,0x01,0x51,0x09,0x06
    ]);
  }
  getVramPage() {
    const vPage = (this.portB0 >> 1) & 0x03;
    if (this.mem.mode === "mode1" || this.mem.mode === "mode3" || this.mem.mode === "16") {
      return { ram: this.mem.baseRam, off: (vPage & 1) ? 0x2000 : 0x0000 };
    }
    if (vPage === 0) return { ram: this.mem.baseRam, off: 0x0000 };
    if (vPage === 1) return { ram: this.mem.baseRam, off: 0x2000 };
    if (vPage === 2) return { ram: this.mem.extRam, off: 0x0000 };
    return { ram: this.mem.extRam, off: 0x2000 };
  }
  isGraphicsAtPixel(gx, gy) {
    const { ram, off } = this.getVramPage();
    const chRow = Math.max(0, Math.min(15, Math.floor(Math.max(0, Math.min(191, gy)) / 12)));
    const rowAttr = ram[(off + (chRow << 5)) & 0x3FFF];
    return (rowAttr & 0x80) !== 0;
  }
  inTextMode() {
    const { ram, off } = this.getVramPage();
    return (ram[off & 0x3FFF] & 0x80) === 0;
  }
  getPhaseColors() {
    const m = this.dispMode;
    const ph = m.slice(-1);
    if (ph === "B") return { cHi: this.PAL[5], cLo: this.PAL[3] }; // Cyan / Red
    if (ph === "C") return { cHi: this.PAL[6], cLo: this.PAL[0] }; // Magenta / Lime
    if (ph === "D") return { cHi: this.PAL[0], cLo: this.PAL[6] }; // Lime / Magenta
    return { cHi: this.PAL[3], cLo: this.PAL[5] }; // Phase A: Red / Cyan
  }
  burstGain() { return this.burst === "off" ? 0 : this.burst === "light" ? 0.35 : this.burst === "medium" ? 0.65 : 1.0; }
  // Fade an artifact colour toward grey of the same brightness.
  burstColor(c) {
    const k = this.burstGain(), r = c & 0xFF, g = (c >> 8) & 0xFF, b = (c >> 16) & 0xFF, y = (r * 77 + g * 150 + b * 29) >> 8;
    const m = (v) => (y + (v - y) * k) | 0;
    return (0xFF000000 | (m(b) << 16) | (m(g) << 8) | m(r)) >>> 0;
  }
  applySvideoChromaFilter(dstStart) {
    const tmp = this.svTmp;
    for (let x = 0; x < 256; x++) {
      const c = this.buf32[dstStart + x];
      const r = c & 0xFF, g = (c >> 8) & 0xFF, b = (c >> 16) & 0xFF;
      const y = 0.299 * r + 0.587 * g + 0.114 * b;
      tmp[x * 3] = y;
      tmp[x * 3 + 1] = b - y;
      tmp[x * 3 + 2] = r - y;
    }
    for (let x = 0; x < 256; x++) {
      const x0 = Math.max(0, x - 1) * 3, x1 = x * 3, x2 = Math.min(255, x + 1) * 3;
      const y = tmp[x1];
      const cb = 0.22 * tmp[x0 + 1] + 0.56 * tmp[x1 + 1] + 0.22 * tmp[x2 + 1];
      const cr = 0.22 * tmp[x0 + 2] + 0.56 * tmp[x1 + 2] + 0.22 * tmp[x2 + 2];
      const clamp = (v) => v < 0 ? 0 : v > 255 ? 255 : (v + 0.5) | 0;
      const r = clamp(y + cr);
      const g = clamp(y - 0.5093697 * cr - 0.1942078 * cb);
      const b = clamp(y + cb);
      this.buf32[dstStart + x] = 0xFF000000 | (b << 16) | (g << 8) | r;
    }
  }
  applyHorizontalFilter(dstStart, isPalMode) {
    const f = this.filterMode;
    if (f === "off") return;
    const w = f === "light" ? (isPalMode ? 0.14 : 0.18) : (f === "medium" ? (isPalMode ? 0.25 : 0.30) : (isPalMode ? 0.36 : 0.42));
    const wc = 1 - 2 * w;
    for (let x = 0; x < 256; x++) {
      const c0 = this.buf32[dstStart + Math.max(0, x - 1)];
      const c1 = this.buf32[dstStart + x];
      const c2 = this.buf32[dstStart + Math.min(255, x + 1)];
      const r = ((c0 & 0xFF) * w + (c1 & 0xFF) * wc + (c2 & 0xFF) * w) | 0;
      const g = (((c0 >> 8) & 0xFF) * w + ((c1 >> 8) & 0xFF) * wc + ((c2 >> 8) & 0xFF) * w) | 0;
      const b = (((c0 >> 16) & 0xFF) * w + ((c1 >> 16) & 0xFF) * wc + ((c2 >> 16) & 0xFF) * w) | 0;
      this.buf32[dstStart + x] = 0xFF000000 | (b << 16) | (g << 8) | r;
    }
  }
  applyCompositeNtsc(dstStart) {
    if (this.isPal) {
      this.applyHorizontalFilter(dstStart, true);
      return;
    }
    const { cHi, cLo } = this.getPhaseColors();
    const lum = this.lumaTmp;
    for (let x = 0; x < 256; x++) {
      const c = this.buf32[dstStart + x];
      lum[x] = (((c & 0xFF) * 77 + ((c >> 8) & 0xFF) * 150 + ((c >> 16) & 0xFF) * 29) >> 8) & 0xFF;
    }
    const f = this.filterMode;
    const chromaAtten = 1; // Colorburst is applied to the whole composite line afterwards.
    const thresh = 24;
    const rHi = cHi & 0xFF, gHi = (cHi >> 8) & 0xFF, bHi = (cHi >> 16) & 0xFF;
    const rLo = cLo & 0xFF, gLo = (cLo >> 8) & 0xFF, bLo = (cLo >> 16) & 0xFF;
    for (let x = 0; x < 256; x += 2) {
      const d = lum[x] - lum[x + 1];
      const ad = d < 0 ? -d : d;
      if (ad > thresh) {
        const isHi = d > 0;
        const ar = isHi ? rHi : rLo, ag = isHi ? gHi : gLo, ab = isHi ? bHi : bLo;
        const k = Math.min(1.0, (ad - thresh) / 68) * chromaAtten;
        const ik = 1 - k;
        for (let s = 0; s < 2; s++) {
          const base = this.buf32[dstStart + x + s];
          const br = base & 0xFF, bg = (base >> 8) & 0xFF, bb = (base >> 16) & 0xFF;
          // Add only the artifact chroma, so the source colour and brightness survive.
          const ay = (ar * 77 + ag * 150 + ab * 29) >> 8;
          const clamp = (v) => v < 0 ? 0 : v > 255 ? 255 : v | 0;
          const nr = clamp(br + (ar - ay) * k), ng = clamp(bg + (ag - ay) * k), nb = clamp(bb + (ab - ay) * k);
          this.buf32[dstStart + x + s] = 0xFF000000 | (nb << 16) | (ng << 8) | nr;
        }
      }
    }
    this.applyHorizontalFilter(dstStart, false);
  }
  renderScanline(line) {
    this.drawScanline(line);
    // Composite NTSC & S-Video: Colorburst scales all colour on the line, border included.
    if (line < this.H && (this.dispMode.startsWith("comp") || this.dispMode === "s-video") && !this.isPal && this.burst !== "heavy") {
      for (let i = line * this.W, end = i + this.W; i < end; i++) this.buf32[i] = this.burstColor(this.buf32[i]);
    }
  }
  drawScanline(line) {
    if (line >= this.H) return;
    const rowOff = line * this.W;
    const { ram, off } = this.getVramPage();
    const y = line - 12;
    const chRow = (line >= 12 && line < 204) ? ((y / 12) | 0) : 0;
    const rowAttr = ram[(off + (chRow << 5)) & 0x3FFF];
    const ag = (rowAttr & 0x80) !== 0;
    const gm = (rowAttr >> 2) & 0x07;
    const css = (rowAttr >> 1) & 1;
    const borderCol = this.mapColor(ag ? (css ? 4 : 0) : 8);

    if (line < 12 || line >= 204) {
      this.buf32.fill(borderCol, rowOff, rowOff + this.W);
      return;
    }
    this.buf32.fill(borderCol, rowOff, rowOff + 32);
    this.buf32.fill(borderCol, rowOff + 288, rowOff + 320);

    const dstStart = rowOff + 32;
    const isComp = this.dispMode.startsWith("comp");
    const isMono = this.dispMode.startsWith("mono");
    const isSvideo = (this.dispMode === "s-video");
    const isRgbPure = (this.dispMode === "rgb" || isSvideo);

    if (!ag) {
      const py = y % 12;
      const lineAddr = off + (chRow << 5);
      for (let col = 0; col < 32; col++) {
        const attr = ram[(lineAddr + col) & 0x3FFF];
        const ch = ram[(lineAddr + 0x200 + col) & 0x3FFF];
        const inv = (attr & 0x01) !== 0;
        const cCss = (attr & 0x02) !== 0;
        const ext = (attr & 0x20) !== 0;
        const semi = (attr & 0x40) !== 0;
        const x0 = dstStart + (col << 3);

        if (!semi) {
          const fg = this.mapColor(cCss ? 7 : 0);
          const bg = this.mapColor(cCss ? 10 : 9);
          if (ext) {
            const glyph = this.mem.cgRom[(ch << 4) + py];
            for (let bit = 0; bit < 8; bit++) {
              const on = ((glyph >> (7 - bit)) & 1) ^ (inv ? 1 : 0);
              this.buf32[x0 + bit] = on ? fg : bg;
            }
          } else {
            const base = (ch & 0x3F) * 5;
            const rowBit = py - 2;
            for (let bit = 0; bit < 8; bit++) {
              let on = false;
              if (rowBit >= 0 && rowBit < 7 && bit >= 1 && bit <= 5) {
                on = ((this.M5_FONT[base + (bit - 1)] >> rowBit) & 1) !== 0;
              }
              if (inv) on = !on;
              this.buf32[x0 + bit] = on ? fg : bg;
            }
          }
        } else if (!ext) {
          const fg = this.mapColor((ch >> 4) & 0x07);
          const bg = this.mapColor(8);
          const mask = (py < 6) ? ((ch >> 2) & 3) : (ch & 3);
          this.buf32.fill((mask & 2) ? fg : bg, x0, x0 + 4);
          this.buf32.fill((mask & 1) ? fg : bg, x0 + 4, x0 + 8);
        } else {
          const fg = this.mapColor((cCss ? 4 : 0) + ((ch >> 6) & 0x03));
          const bg = this.mapColor(8);
          const row = (py >> 2);
          const shift = (2 - row) * 2;
          const mask = (ch >> shift) & 3;
          this.buf32.fill((mask & 2) ? fg : bg, x0, x0 + 4);
          this.buf32.fill((mask & 1) ? fg : bg, x0 + 4, x0 + 8);
        }
      }
    } else if (gm === 7 || gm === 5) {
      const gy = (gm === 5) ? (y >> 1) : y;
      const lineAddr = off + 0x200 + (gy << 5);
      if (isMono || isRgbPure || isComp || this.isPal) {
        const fg = (this.dispMode === "monoB") ? 0xFFF4E2D2 : (this.dispMode === "monoG") ? 0xFF44FF44 : (isRgbPure || isComp ? this.PAL[4] : 0xFFF4F4F4);
        const bg = (this.dispMode === "monoB") ? 0xFF0A0806 : (this.dispMode === "monoG") ? 0xFF041404 : (isRgbPure || isComp ? this.PAL[8] : 0xFF080808);
        for (let b = 0; b < 32; b++) {
          const byte = ram[(lineAddr + b) & 0x3FFF];
          const x0 = dstStart + (b << 3);
          for (let bit = 0; bit < 8; bit++) {
            this.buf32[x0 + bit] = ((byte >> (7 - bit)) & 1) ? fg : bg;
          }
        }
      } else {
        const phase = this.getPhaseColors(), cHi = this.burstColor(phase.cHi), cLo = this.burstColor(phase.cLo);
        const cBlack = this.PAL[8], cWhite = this.PAL[4];
        for (let b = 0; b < 32; b++) {
          const byte = ram[(lineAddr + b) & 0x3FFF];
          const x0 = dstStart + (b << 3);
          for (let p = 0; p < 4; p++) {
            const pair = (byte >> (6 - (p << 1))) & 0x03;
            let col = cBlack;
            if (pair === 3) col = cWhite;
            else if (pair === 2) col = cHi;
            else if (pair === 1) col = cLo;
            this.buf32[x0 + (p << 1)] = col;
            this.buf32[x0 + (p << 1) + 1] = col;
          }
        }
      }
    } else {
      const gy = (gm === 4) ? (y >> 1) : (gm <= 2 ? ((y / 3) | 0) : y);
      const stride = (gm <= 1) ? 16 : 32;
      const lineAddr = off + 0x200 + gy * stride;
      const basePal = css ? 4 : 0;
      const pxScale = (gm <= 1) ? 4 : 2;
      for (let b = 0; b < stride; b++) {
        const byte = ram[(lineAddr + b) & 0x3FFF];
        const x0 = dstStart + b * 4 * pxScale;
        for (let p = 0; p < 4; p++) {
          const c = this.mapColor(basePal + ((byte >> (6 - (p << 1))) & 0x03));
          for (let k = 0; k < pxScale; k++) this.buf32[x0 + p * pxScale + k] = c;
        }
      }
    }

    if (isComp) this.applyCompositeNtsc(dstStart);
    else {
      if (isSvideo) this.applySvideoChromaFilter(dstStart);
      if (this.filterMode !== "off") this.applyHorizontalFilter(dstStart, this.isPal);
    }
    if (!this.suppressSelectionOverlay && this.selectionOverlay) {
      this.selectionOverlay(line, chRow, ag);
    }
  }
  mapColor(idx) {
    const c = this.PAL[idx & 15];
    if (!this.dispMode.startsWith("mono")) return c;
    const r = c & 0xFF, g = (c >> 8) & 0xFF, b = (c >> 16) & 0xFF;
    const luma = ((r * 77 + g * 150 + b * 29) >> 8) & 0xFF;
    if (this.dispMode === "monoB") return (0xFF000000 | (luma << 16) | (((luma * 238) >> 8) << 8) | ((luma * 220) >> 8)) >>> 0;
    if (this.dispMode === "monoG") return 0xFF000000 | ((luma >> 3) << 16) | (luma << 8) | (luma >> 3);
    return 0xFF000000 | (luma << 16) | (luma << 8) | luma;
  }
}
/* 3. Z80 CPU CORE */
class Z80 {
  constructor(bus) {
    this.bus = bus;
    this.reg = new Uint8Array(8);
    this.alt = new Uint8Array(8);
    this.ix = 0; this.iy = 0; this.sp = 0xFFFF; this.pc = 0;
    this.i = 0; this.rReg = 0;
    this.iff1 = 0; this.iff2 = 0; this.im = 0;
    this.eiDelay = false;
    this.halted = false;
    this.szp = new Uint8Array(256);
    for (let v = 0; v < 256; v++) {
      let p = 0;
      for (let b = 0; b < 8; b++) p ^= (v >> b) & 1;
      this.szp[v] = (v & 0x80) | (v === 0 ? 0x40 : 0) | (p ? 0 : 0x04);
    }
  }
  reset() {
    this.pc = 0; this.sp = 0xFFFF; this.i = 0; this.rReg = 0;
    this.iff1 = 0; this.iff2 = 0; this.im = 0; this.eiDelay = false; this.halted = false;
    this.reg[6] = 0xFF; this.reg[7] = 0xFF;
  }
  readMem(addr) {
    if (!this.bus.msx && addr < 0x8000) this.memWait++;
    return this.bus.read(addr);
  }
  writeMem(addr, val) {
    if (!this.bus.msx && addr < 0x8000) this.memWait++;
    this.bus.write(addr, val);
  }
  inPortW(port) {
    if ((port & 0xF0) === 0xA0) this.ioWait++;
    return this.bus.inPort(port);
  }
  outPortW(port, val) {
    if ((port & 0xF0) === 0xA0) this.ioWait++;
    this.bus.outPort(port, val);
  }
  fetchM1() {
    this.m1++;
    const v = this.bus.read(this.pc);
    this.pc = (this.pc + 1) & 0xFFFF;
    return v;
  }
  irq(vec) {
    if (!this.iff1 || this.eiDelay) return 0;
    this.halted = false;
    this.iff1 = 0; this.iff2 = 0;
    this.memWait = 0;
    this.push16(this.pc);
    if (this.im === 2) {
      const addr = (this.i << 8) | (vec & 0xFF);
      this.pc = this.readMem(addr) | (this.readMem((addr + 1) & 0xFFFF) << 8);
      return 19 + this.memWait;
    }
    this.pc = 0x0038;
    return 13 + this.memWait;
  }
  fetch8() { const v = this.readMem(this.pc); this.pc = (this.pc + 1) & 0xFFFF; return v; }
  fetch16() { const l = this.fetch8(); return l | (this.fetch8() << 8); }
  push16(v) {
    this.sp = (this.sp - 1) & 0xFFFF; this.writeMem(this.sp, (v >> 8) & 0xFF);
    this.sp = (this.sp - 1) & 0xFFFF; this.writeMem(this.sp, v & 0xFF);
  }
  pop16() {
    const l = this.readMem(this.sp); this.sp = (this.sp + 1) & 0xFFFF;
    const h = this.readMem(this.sp); this.sp = (this.sp + 1) & 0xFFFF;
    return l | (h << 8);
  }
  getRP(p) {
    if (p === 0) return (this.reg[0] << 8) | this.reg[1];
    if (p === 1) return (this.reg[2] << 8) | this.reg[3];
    if (p === 2) return (this.reg[4] << 8) | this.reg[5];
    return this.sp;
  }
  setRP(p, v) {
    v &= 0xFFFF;
    if (p === 0) { this.reg[0] = v >> 8; this.reg[1] = v & 0xFF; }
    else if (p === 1) { this.reg[2] = v >> 8; this.reg[3] = v & 0xFF; }
    else if (p === 2) { this.reg[4] = v >> 8; this.reg[5] = v & 0xFF; }
    else this.sp = v;
  }
  getRP2(p) { return p === 3 ? ((this.reg[7] << 8) | this.reg[6]) : this.getRP(p); }
  setRP2(p, v) {
    if (p === 3) { this.reg[7] = (v >> 8) & 0xFF; this.reg[6] = v & 0xFF; }
    else this.setRP(p, v);
  }
  cond(cc) {
    const f = this.reg[6];
    switch (cc) {
      case 0: return !(f & 0x40); case 1: return !!(f & 0x40);
      case 2: return !(f & 0x01); case 3: return !!(f & 0x01);
      case 4: return !(f & 0x04); case 5: return !!(f & 0x04);
      case 6: return !(f & 0x80); case 7: return !!(f & 0x80);
    }
  }
  alu(op, b) {
    const a = this.reg[7], c = this.reg[6] & 1;
    let res = 0, f = 0;
    if (op === 0 || op === 1) {
      const cy = op === 1 ? c : 0;
      res = a + b + cy;
      f = (this.szp[res & 0xFF] & 0xC0) | (res > 0xFF ? 1 : 0) | (((a ^ b ^ res) & 0x10) ? 0x10 : 0) | (((~(a ^ b) & (a ^ res)) & 0x80) ? 0x04 : 0);
      this.reg[7] = res & 0xFF; this.reg[6] = f;
    } else if (op === 2 || op === 3 || op === 7) {
      const cy = op === 3 ? c : 0;
      res = a - b - cy;
      f = 0x02 | (this.szp[res & 0xFF] & 0xC0) | (res < 0 ? 1 : 0) | (((a ^ b ^ res) & 0x10) ? 0x10 : 0) | ((((a ^ b) & (a ^ res)) & 0x80) ? 0x04 : 0);
      if (op !== 7) this.reg[7] = res & 0xFF;
      this.reg[6] = f;
    } else if (op === 4) {
      res = a & b; this.reg[7] = res; this.reg[6] = this.szp[res] | 0x10;
    } else if (op === 5) {
      res = a ^ b; this.reg[7] = res; this.reg[6] = this.szp[res];
    } else if (op === 6) {
      res = a | b; this.reg[7] = res; this.reg[6] = this.szp[res];
    }
  }
  rotShift(op, v) {
    const c = this.reg[6] & 1;
    let nc = 0;
    if (op === 0) { nc = v >> 7; v = ((v << 1) | nc) & 0xFF; }
    else if (op === 1) { nc = v & 1; v = ((v >> 1) | (nc << 7)) & 0xFF; }
    else if (op === 2) { nc = v >> 7; v = ((v << 1) | c) & 0xFF; }
    else if (op === 3) { nc = v & 1; v = ((v >> 1) | (c << 7)) & 0xFF; }
    else if (op === 4) { nc = v >> 7; v = (v << 1) & 0xFF; }
    else if (op === 5) { nc = v & 1; v = ((v >> 1) | (v & 0x80)) & 0xFF; }
    else if (op === 6) { nc = v >> 7; v = ((v << 1) | 1) & 0xFF; }
    else if (op === 7) { nc = v & 1; v = (v >> 1) & 0xFF; }
    this.reg[6] = this.szp[v] | nc;
    return v;
  }
  step() {
    const flushEi = this.eiDelay;
    this.eiDelay = false;
    this.diCleared = false;
    this.m1 = 0;
    this.memWait = 0;
    this.ioWait = 0;
    const cyc = this.execOne() + this.m1 + this.memWait + this.ioWait;
    if (flushEi && !this.eiDelay && !this.diCleared) { this.iff1 = 1; this.iff2 = 1; }
    return cyc;
  }
  execOne() {
    if (this.halted) { this.m1 = 1; return 4; }
    this.rReg = (this.rReg & 0x80) | ((this.rReg + 1) & 0x7F);
    let op = this.fetchM1();
    let idxMode = 0, pfxGuard = 0, pfxCyc = 0;
    while ((op === 0xDD || op === 0xFD) && pfxGuard++ < 8) {
      idxMode = (op === 0xDD) ? 1 : 2;
      pfxCyc += 4;
      this.rReg = (this.rReg & 0x80) | ((this.rReg + 1) & 0x7F);
      op = this.fetchM1();
    }
    const getHL = () => idxMode === 1 ? this.ix : (idxMode === 2 ? this.iy : ((this.reg[4] << 8) | this.reg[5]));
    const setHL = (v) => {
      v &= 0xFFFF;
      if (idxMode === 1) this.ix = v;
      else if (idxMode === 2) this.iy = v;
      else { this.reg[4] = v >> 8; this.reg[5] = v & 0xFF; }
    };
    const effAddr = () => {
      if (idxMode === 0) return (this.reg[4] << 8) | this.reg[5];
      const d = (this.fetch8() << 24) >> 24;
      return (getHL() + d) & 0xFFFF;
    };

    if (op === 0xCB) {
      const addr = idxMode ? effAddr() : ((this.reg[4] << 8) | this.reg[5]);
      if (!idxMode) { this.rReg = (this.rReg & 0x80) | ((this.rReg + 1) & 0x7F); }
      const cb = idxMode ? this.fetch8() : this.fetchM1();
      const x = cb >> 6, y = (cb >> 3) & 7, z = cb & 7;
      let val = (idxMode || z === 6) ? this.readMem(addr) : this.reg[z];
      if (x === 0) {
        val = this.rotShift(y, val);
        if (idxMode || z === 6) { this.writeMem(addr, val); if (idxMode && z !== 6) this.reg[z] = val; }
        else this.reg[z] = val;
      } else if (x === 1) {
        const zf = (val & (1 << y)) ? 0 : 0x40;
        this.reg[6] = (this.reg[6] & 1) | 0x10 | zf | (zf ? 0x04 : 0) | (y === 7 && !zf ? 0x80 : 0);
      } else if (x === 2) {
        val &= ~(1 << y);
        if (idxMode || z === 6) { this.writeMem(addr, val); if (idxMode && z !== 6) this.reg[z] = val; } else this.reg[z] = val;
      } else {
        val |= (1 << y);
        if (idxMode || z === 6) { this.writeMem(addr, val); if (idxMode && z !== 6) this.reg[z] = val; } else this.reg[z] = val;
      }
      if (idxMode) return (pfxCyc - 4) + (x === 1 ? 20 : 23);
      if (z === 6) return (x === 1 ? 12 : 15);
      return 8;
    }

    if (op === 0xED) {
      this.rReg = (this.rReg & 0x80) | ((this.rReg + 1) & 0x7F);
      const ed = this.fetchM1();
      const x = ed >> 6, y = (ed >> 3) & 7, z = ed & 7, p = y >> 1, q = y & 1;
      if (x === 1) {
        if (z === 0) {
          const v = this.inPortW((this.reg[0] << 8) | this.reg[1]);
          if (y !== 6) this.reg[y] = v;
          this.reg[6] = (this.reg[6] & 1) | this.szp[v];
          return 12;
        }
        if (z === 1) { this.outPortW((this.reg[0] << 8) | this.reg[1], y === 6 ? 0 : this.reg[y]); return 12; }
        if (z === 2) {
          const hl = (this.reg[4] << 8) | this.reg[5], rp = this.getRP(p), cy = this.reg[6] & 1;
          const res = q ? (hl + rp + cy) : (hl - rp - cy);
          this.reg[4] = (res >> 8) & 0xFF; this.reg[5] = res & 0xFF;
          this.reg[6] = (q ? 0 : 2) | ((res >> 8) & 0x80) | ((res & 0xFFFF) === 0 ? 0x40 : 0) | ((res < 0 || res > 0xFFFF) ? 1 : 0) | (((hl ^ rp ^ res) & 0x1000) ? 0x10 : 0) | (((q ? ~(hl ^ rp) : (hl ^ rp)) & (hl ^ res) & 0x8000) ? 4 : 0);
          return 15;
        }
        if (z === 3) {
          const nn = this.fetch16();
          if (q) this.setRP(p, this.readMem(nn) | (this.readMem((nn + 1) & 0xFFFF) << 8));
          else { const v = this.getRP(p); this.writeMem(nn, v & 0xFF); this.writeMem((nn + 1) & 0xFFFF, v >> 8); }
          return 20;
        }
        if (z === 4) { const a = this.reg[7]; this.reg[7] = 0; this.alu(2, a); return 8; }
        if (z === 5) { if (y !== 1) this.iff1 = this.iff2; this.pc = this.pop16(); return 14; }
        if (z === 6) { this.im = [0, 0, 1, 2, 0, 0, 1, 2][y]; return 8; }
        if (z === 7) {
          if (y === 0) this.i = this.reg[7];
          else if (y === 1) this.rReg = this.reg[7];
          else if (y === 2) {
            this.reg[7] = this.i;
            this.reg[6] = (this.reg[6] & 1) | (this.i & 0x80) | (this.i === 0 ? 0x40 : 0) | (this.iff2 ? 4 : 0);
          } else if (y === 3) {
            this.reg[7] = this.rReg;
            this.reg[6] = (this.reg[6] & 1) | (this.rReg & 0x80) | (this.rReg === 0 ? 0x40 : 0) | (this.iff2 ? 4 : 0);
          } else if (y === 4 || y === 5) {
            const hl = (this.reg[4] << 8) | this.reg[5], m = this.readMem(hl), a = this.reg[7];
            if (y === 5) { this.writeMem(hl, ((m << 4) | (a & 0x0F)) & 0xFF); this.reg[7] = (a & 0xF0) | (m >> 4); }
            else { this.writeMem(hl, ((a << 4) | (m >> 4)) & 0xFF); this.reg[7] = (a & 0xF0) | (m & 0x0F); }
            this.reg[6] = (this.reg[6] & 1) | this.szp[this.reg[7]];
            return 18;
          }
          return 9;
        }
      }
      if (x === 2 && y >= 4) {
        const dir = (y & 1) ? -1 : 1, rep = y >= 6;
        let hl = (this.reg[4] << 8) | this.reg[5], de = (this.reg[2] << 8) | this.reg[3], bc = (this.reg[0] << 8) | this.reg[1];
        if (z === 0) {
          this.writeMem(de, this.readMem(hl));
          hl = (hl + dir) & 0xFFFF; de = (de + dir) & 0xFFFF; bc = (bc - 1) & 0xFFFF;
          this.setRP(2, hl); this.setRP(1, de); this.setRP(0, bc);
          this.reg[6] = (this.reg[6] & 0xC1) | (bc ? 0x04 : 0);
          if (rep && bc) { this.pc = (this.pc - 2) & 0xFFFF; return 21; }
          return 16;
        }
        if (z === 1) {
          const m = this.readMem(hl), res = (this.reg[7] - m) & 0xFF;
          hl = (hl + dir) & 0xFFFF; bc = (bc - 1) & 0xFFFF;
          this.setRP(2, hl); this.setRP(0, bc);
          this.reg[6] = (this.reg[6] & 1) | 2 | (res & 0x80) | (res === 0 ? 0x40 : 0) | (bc ? 0x04 : 0) | ((this.reg[7] ^ m ^ res) & 0x10);
          if (rep && bc && res !== 0) { this.pc = (this.pc - 2) & 0xFFFF; return 21; }
          return 16;
        }
        if (z === 2) {
          const v = this.inPortW(bc);
          this.writeMem(hl, v);
          hl = (hl + dir) & 0xFFFF; this.reg[0] = (this.reg[0] - 1) & 0xFF;
          this.setRP(2, hl);
          this.reg[6] = 2 | (this.reg[0] === 0 ? 0x40 : 0);
          if (rep && this.reg[0]) { this.pc = (this.pc - 2) & 0xFFFF; return 21; }
          return 16;
        }
        if (z === 3) {
          const v = this.readMem(hl);
          this.reg[0] = (this.reg[0] - 1) & 0xFF;
          this.outPortW((this.reg[0] << 8) | this.reg[1], v);
          hl = (hl + dir) & 0xFFFF; this.setRP(2, hl);
          this.reg[6] = 2 | (this.reg[0] === 0 ? 0x40 : 0);
          if (rep && this.reg[0]) { this.pc = (this.pc - 2) & 0xFFFF; return 21; }
          return 16;
        }
      }
      return 8;
    }

    const x = op >> 6, y = (op >> 3) & 7, z = op & 7, p = y >> 1, q = y & 1;
    const readR = (rIdx) => {
      if (rIdx === 6) return this.readMem(effAddr());
      if (idxMode && (rIdx === 4 || rIdx === 5)) {
        const v = getHL(); return rIdx === 4 ? (v >> 8) : (v & 0xFF);
      }
      return this.reg[rIdx];
    };
    const writeR = (rIdx, val) => {
      val &= 0xFF;
      if (rIdx === 6) { this.writeMem(effAddr(), val); return; }
      if (idxMode && (rIdx === 4 || rIdx === 5)) {
        const v = getHL();
        setHL(rIdx === 4 ? ((val << 8) | (v & 0xFF)) : ((v & 0xFF00) | val));
        return;
      }
      this.reg[rIdx] = val;
    };

    if (x === 0) {
      if (z === 0) {
        if (y === 0) return 4;
        if (y === 1) {
          let t = this.reg[7]; this.reg[7] = this.alt[7]; this.alt[7] = t;
          t = this.reg[6]; this.reg[6] = this.alt[6]; this.alt[6] = t;
          return 4;
        }
        if (y === 2) {
          const d = (this.fetch8() << 24) >> 24;
          this.reg[0] = (this.reg[0] - 1) & 0xFF;
          if (this.reg[0]) { this.pc = (this.pc + d) & 0xFFFF; return 13; }
          return 8;
        }
        if (y === 3) { const d = (this.fetch8() << 24) >> 24; this.pc = (this.pc + d) & 0xFFFF; return 12; }
        const d = (this.fetch8() << 24) >> 24;
        if (this.cond(y - 4)) { this.pc = (this.pc + d) & 0xFFFF; return 12; }
        return 7;
      }
      if (z === 1) {
        const rpVal = (p === 2 && idxMode) ? getHL() : this.getRP(p);
        if (!q) {
          const nn = this.fetch16();
          if (p === 2 && idxMode) { setHL(nn); return pfxCyc + 10; } this.setRP(p, nn); return 10;
        } else {
          const hl = getHL(), res = hl + rpVal;
          setHL(res);
          this.reg[6] = (this.reg[6] & 0xC4) | (res > 0xFFFF ? 1 : 0) | (((hl ^ rpVal ^ res) & 0x1000) ? 0x10 : 0);
          return (idxMode ? pfxCyc : 0) + 11;
        }
      }
      if (z === 2) {
        if (p === 0) { const bc = this.getRP(0); if (q) this.reg[7] = this.readMem(bc); else this.writeMem(bc, this.reg[7]); return 7; }
        if (p === 1) { const de = this.getRP(1); if (q) this.reg[7] = this.readMem(de); else this.writeMem(de, this.reg[7]); return 7; }
        const nn = this.fetch16();
        if (p === 2) {
          if (q) setHL(this.readMem(nn) | (this.readMem((nn + 1) & 0xFFFF) << 8));
          else { const v = getHL(); this.writeMem(nn, v & 0xFF); this.writeMem((nn + 1) & 0xFFFF, v >> 8); }
          return (idxMode ? pfxCyc : 0) + 16;
        }
        if (q) this.reg[7] = this.readMem(nn); else this.writeMem(nn, this.reg[7]);
        return 13;
      }
      if (z === 3) {
        const v = ((p === 2 && idxMode) ? getHL() : this.getRP(p)) + (q ? -1 : 1);
        if (p === 2 && idxMode) { setHL(v); return pfxCyc + 6; } this.setRP(p, v); return 6;
      }
      if (z === 4 || z === 5) {
        const inc = z === 4;
        const addr = (y === 6) ? effAddr() : 0;
        const v = (y === 6) ? this.readMem(addr) : readR(y);
        const res = (v + (inc ? 1 : -1)) & 0xFF;
        if (y === 6) this.writeMem(addr, res); else writeR(y, res);
        this.reg[6] = (this.reg[6] & 1) | (this.szp[res] & 0xC0) | (inc ? 0 : 2) | (res === (inc ? 0x80 : 0x7F) ? 4 : 0) | (((v ^ res) & 0x10) ? 0x10 : 0);
        return (y === 6) ? (idxMode ? (pfxCyc - 4) + 23 : 11) : ((idxMode && (y === 4 || y === 5)) ? pfxCyc + 4 : 4);
      }
      if (z === 6) {
        if (y === 6) { const a = effAddr(); this.writeMem(a, this.fetch8()); return idxMode ? (pfxCyc - 4) + 19 : 10; }
        writeR(y, this.fetch8()); return (idxMode && (y === 4 || y === 5)) ? pfxCyc + 7 : 7;
      }
      if (z === 7) {
        if (y < 4) {
          const nc = (y & 1) ? (this.reg[7] & 1) : (this.reg[7] >> 7);
          const keep = this.reg[6] & 0xC4;
          this.reg[7] = this.rotShift(y, this.reg[7]);
          this.reg[6] = keep | nc;
        } else if (y === 4) {
          let a = this.reg[7], c = this.reg[6] & 1, n = this.reg[6] & 2, h = this.reg[6] & 0x10, adj = 0;
          if (h || (a & 0x0F) > 9) adj |= 0x06;
          if (c || a > 0x99) { adj |= 0x60; c = 1; }
          const h2 = (n ? (h && (a & 0x0F) < 6) : (a & 0x0F) > 9) ? 0x10 : 0;
          a = (n ? (a - adj) : (a + adj)) & 0xFF;
          this.reg[7] = a; this.reg[6] = (this.reg[6] & 2) | this.szp[a] | c | h2;
        } else if (y === 5) { this.reg[7] ^= 0xFF; this.reg[6] |= 0x12; }
        else if (y === 6) this.reg[6] = (this.reg[6] & 0xC4) | 1;
        else this.reg[6] = (this.reg[6] & 0xC4) | ((this.reg[6] & 1) ? 0x10 : 1);
        return 4;
      }
    }
    if (x === 1) {
      if (y === 6 && z === 6) { this.halted = true; return 4; }
      if (y === 6 || z === 6) {
        const addr = effAddr();
        if (y === 6) this.writeMem(addr, this.reg[z]);
        else this.reg[y] = this.readMem(addr);
        return idxMode ? 19 : 7;
      }
      writeR(y, readR(z));
      return (idxMode && (y === 4 || y === 5 || z === 4 || z === 5)) ? pfxCyc + 4 : 4;
    }
    if (x === 2) {
      this.alu(y, readR(z));
      return (z === 6) ? (idxMode ? (pfxCyc - 4) + 19 : 7) : ((idxMode && (z === 4 || z === 5)) ? pfxCyc + 4 : 4);
    }
    if (x === 3) {
      if (z === 0) { if (this.cond(y)) { this.pc = this.pop16(); return 11; } return 5; }
      if (z === 1) {
        if (!q) {
          const v = this.pop16();
          if (p === 2 && idxMode) { setHL(v); return pfxCyc + 10; } this.setRP2(p, v); return 10;
        }
        if (p === 0) { this.pc = this.pop16(); return 10; }
        if (p === 1) {
          for (let i = 0; i < 6; i++) { const t = this.reg[i]; this.reg[i] = this.alt[i]; this.alt[i] = t; }
          return 4;
        }
        if (p === 2) { this.pc = getHL(); return (idxMode ? pfxCyc : 0) + 4; }
        if (p === 3) { this.sp = getHL(); return (idxMode ? pfxCyc : 0) + 6; }
      }
      if (z === 2) { const nn = this.fetch16(); if (this.cond(y)) this.pc = nn; return 10; }
      if (z === 3) {
        if (y === 0) { this.pc = this.fetch16(); return 10; }
        if (y === 2) { this.outPortW((this.reg[7] << 8) | this.fetch8(), this.reg[7]); return 11; }
        if (y === 3) { this.reg[7] = this.inPortW((this.reg[7] << 8) | this.fetch8()); return 11; }
        if (y === 4) { const spv = this.pop16(), hlv = getHL(); this.push16(hlv); setHL(spv); return (idxMode ? pfxCyc : 0) + 19; }
        if (y === 5) {
          const de = this.getRP(1), hl = (this.reg[4] << 8) | this.reg[5];
          this.setRP(1, hl); this.setRP(2, de); return 4;
        }
        if (y === 6) { this.iff1 = 0; this.iff2 = 0; this.eiDelay = false; this.diCleared = true; return 4; }
        if (y === 7) { this.eiDelay = true; return 4; }
      }
      if (z === 4) { const nn = this.fetch16(); if (this.cond(y)) { this.push16(this.pc); this.pc = nn; return 17; } return 10; }
      if (z === 5) {
        if (!q) { const isI = (p === 2 && idxMode); this.push16(isI ? getHL() : this.getRP2(p)); return (isI ? pfxCyc : 0) + 11; }
        if (p === 0) { const nn = this.fetch16(); this.push16(this.pc); this.pc = nn; return 17; }
      }
      if (z === 6) { this.alu(y, this.fetch8()); return 7; }
      if (z === 7) { this.push16(this.pc); this.pc = y << 3; return 11; }
    }
    return 4;
  }
}

/* 4. AY-3-8910 PSG + JOYSTICK PORT A */
class PSG {
  constructor() { this.VOL = []; this.reset(); }
  reset() {
    this.tickAcc = 0;
    this.regs = new Uint8Array(16);
    this.addr = 0;
    this.joy = 0xFF;
    this.cnt = new Int32Array(3);
    this.out = new Uint8Array(3);
    this.ncnt = 0; this.rng = 1; this.nout = 0;
    this.ecnt = 0; this.estep = 0; this.evol = 0;
    this.VOL = [0, 0.01, 0.015, 0.022, 0.032, 0.046, 0.065, 0.092, 0.13, 0.185, 0.26, 0.37, 0.52, 0.74, 0.9, 1.0];
  }
  writeAddr(v) { this.addr = v & 0x0F; }
  writeData(v) {
    this.regs[this.addr] = v & 0xFF;
    if (this.addr === 13) { this.estep = 0; this.ecnt = 0; }
  }
  readData() {
    if (this.addr !== 14) return this.regs[this.addr];
    // Register 15 bit 6 = 1 selects Port 1 (0xC0), bit 6 = 0 selects Port 2 (0x80).
    const port = (this.regs[7] & 0x80) ? ((this.regs[15] & 0x40) ? 0 : 1) : 0;
    return this.joy & (this.joyRead ? this.joyRead(port) : 0xFF);
  }
  step(cycles) {
    this.tickAcc = (this.tickAcc || 0) + cycles / 16;
    const ticks = Math.floor(this.tickAcc);
    this.tickAcc -= ticks;
    for (let t = 0; t < ticks; t++) {
      for (let c = 0; c < 3; c++) {
        const per = ((this.regs[c * 2 + 1] & 0x0F) << 8) | this.regs[c * 2];
        if (++this.cnt[c] >= (per || 1)) { this.cnt[c] = 0; this.out[c] ^= 1; }
      }
      const nper = this.regs[6] & 0x1F;
      if (++this.ncnt >= ((nper || 1) << 1)) {
        this.ncnt = 0;
        const bit = (this.rng ^ (this.rng >> 3)) & 1;
        this.rng = (this.rng >> 1) | (bit << 16);
        this.nout = this.rng & 1;
      }
      const eper = (this.regs[12] << 8) | this.regs[11];
      if (++this.ecnt >= ((eper || 1) << 1)) {
        this.ecnt = 0;
        const shape = this.regs[13] & 0x0F;
        const up = (shape & 4) !== 0;
        this.evol = up ? (this.estep & 15) : (15 - (this.estep & 15));
        if (this.estep < 15) this.estep++;
        else if (!(shape & 8)) this.evol = 0;
      }
    }
    let mix = 0;
    const mixer = this.regs[7];
    for (let c = 0; c < 3; c++) {
      const toneOn = ((mixer >> c) & 1) ? 1 : this.out[c];
      const noiseOn = ((mixer >> (c + 3)) & 1) ? 1 : this.nout;
      if (toneOn & noiseOn) {
        const r8 = this.regs[8 + c];
        const v = (r8 & 0x10) ? this.evol : (r8 & 0x0F);
        mix += this.VOL[v];
      }
    }
    return mix * 0.25;
  }
}

/* 5. INDEPENDENT READ TAPE (.cas/.cmt/.p6/.p6t/.wav) & SEPARATE SAVE TAPE (.wav / .p6t Ver.2) */
class TapeDeck {
  constructor() {
    this.rate = 44100;
    this.samples = new Float32Array(0);
    this.pos = 0;
    this.motor = false;
    this.motorOffCount = 0;
    this.playing = false;
    this.bitQueue = [];
    this.bytePtr = 0;
    this.readBaud = 1200;
    this.hasReadTape = false;
    this.readRawBytes = null;
    this.readFormat = "";
    this.readName = "";
    this.readSegments = [];
    this.readSegIdx = 0;
    this.readSegByte = 0;
    this.readGapT = 0;
    this.readByteAcc = 0;
    this.saveBlocks = [];
    this.curSaveBlock = null;
    this.saveBaud = 1200;
    this.saveCursorSec = null;
    this.saveMonActive = false;
    this.saveMonQueue = [];
    this.saveMonPhase = 0;
    this.savePeak = 0;
    this.live = false;
    this.liveQueue = [];
    this.liveLevel = 0;
  }
  hasSaveData() { return this.saveBlocks.some((b) => b.bytes && b.bytes.length > 0); }
  ejectReadTape() {
    this.samples = new Float32Array(0);
    this.pos = 0;
    this.playing = false;
    this.bitQueue = [];
    this.bytePtr = 0;
    this.readSegIdx = 0;
    this.readSegByte = 0;
    this.readGapT = 0;
    this.readByteAcc = 0;
    this.hasReadTape = false;
    this.readRawBytes = null;
    this.readFormat = "";
    this.readName = "";
    this.readSegments = [];
    if (!this.curSaveBlock) this.motor = false;
  }
  discardSaveTape() {
    this.saveBlocks = [];
    this.curSaveBlock = null;
    this.saveBaud = 1200;
    this.saveCursorSec = null;
    this.saveMonQueue = [];
    if (!this.playing) this.motor = false;
  }
  parseP6t(bytes) {
    const len = bytes.length;
    if (len < 19) return null;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, len);
    const betaSize = dv.getUint32(len - 4, true);
    if (betaSize >= len - 6 || bytes[betaSize] !== 0x50 || bytes[betaSize + 1] !== 0x36) return null;
    const ver = bytes[betaSize + 2];
    const numBlocks = bytes[betaSize + 3];
    let off = betaSize + 4;
    if (ver >= 2) {
      if (off + 5 > len) return null;
      const autoLen = dv.getUint16(off + 3, true);
      off += 5 + autoLen;
      if (off + 2 > len) return null;
      const extraLen = dv.getUint16(off, true);
      off += 2 + extraLen;
    } else {
      if (off + 2 > len) return null;
      const autoLen = dv.getUint16(off, true);
      off += 2 + autoLen;
    }
    const blocks = [];
    let lastIdName = "", lastId = -1;
    for (let i = 0; i < numBlocks && off + 33 <= len - 4; i++) {
      if (bytes[off] !== 0x54 || bytes[off + 1] !== 0x49) break;
      const id = bytes[off + 2];
      let nm = "";
      for (let j = 0; j < 16; j++) {
        const ch = bytes[off + 3 + j];
        if (ch === 0) break;
        if (ch >= 32 && ch < 127) nm += String.fromCharCode(ch);
      }
      nm = nm.trim();
      if (nm) { lastIdName = nm; lastId = id; }
      else if (id === lastId && lastIdName) nm = lastIdName;
      const baud = dv.getUint16(off + 0x13, true) || 1200;
      const silenceMs = dv.getUint16(off + 0x15, true);
      const pilotMs = dv.getUint16(off + 0x17, true);
      const blkOff = dv.getUint32(off + 0x19, true);
      const blkSize = dv.getUint32(off + 0x1D, true);
      if (blkOff + blkSize <= betaSize) {
        blocks.push({ id, name: nm, baud, silenceMs, pilotMs, bytes: bytes.slice(blkOff, blkOff + blkSize) });
      }
      off += 33;
    }
    return blocks.length > 0 ? blocks : null;
  }
  resetReadCursor() {
    this.pos = 0;
    this.bytePtr = 0;
    this.readSegIdx = 0;
    this.readSegByte = 0;
    this.readByteAcc = 0;
    this.readGapT = this.readSegments.length ? Math.round((this.readSegments[0].gapMs || 0) * 3993.6) : 0;
  }
  stepReadCycles(cycles, readyForByte) {
    if (this.live) {
      if (!this.motor) return -1;
      const byteCyc = this.readBaud === 600 ? 79872 : 39936;
      this.readByteAcc += cycles;
      if (this.readByteAcc >= byteCyc) {
        if (readyForByte && this.liveQueue.length) {
          this.readByteAcc -= byteCyc;
          return this.liveQueue.shift();
        }
        this.readByteAcc = byteCyc;
      }
      return -1;
    }
    if (!this.motor || !this.playing) return -1;
    if (!this.readSegments || !this.readSegments.length) return -1;
    if (this.readSegIdx >= this.readSegments.length) { this.playing = false; return -1; }
    const seg = this.readSegments[this.readSegIdx];
    if (this.readGapT > 0) {
      const take = Math.min(cycles, this.readGapT);
      this.readGapT -= take;
      cycles -= take;
      this.pos = Math.min(seg.dataStartSample, this.pos + (take / 3993600) * this.rate);
      if (this.readGapT > 0 || cycles <= 0) return -1;
    }
    const byteCyc = (seg.baud === 600 ? 79872 : 39936);
    this.readByteAcc += cycles;
    if (this.readByteAcc >= byteCyc) {
      this.readByteAcc -= byteCyc;
      if (!readyForByte) return -1;
      const bp = seg.startByte + this.readSegByte;
      if (bp < seg.endByte && bp < this.bitQueue.length) {
        const b = this.bitQueue[bp];
        this.readSegByte++;
        this.bytePtr = bp + 1;
        const frac = this.readSegByte / Math.max(1, seg.endByte - seg.startByte);
        this.pos = Math.floor(seg.dataStartSample + frac * (seg.endSample - seg.dataStartSample));
        if (this.bytePtr >= seg.endByte) {
          this.readSegIdx++;
          this.readSegByte = 0;
          if (this.readSegIdx < this.readSegments.length) {
            this.readGapT = Math.round((this.readSegments[this.readSegIdx].gapMs || 0) * 3993.6);
          } else {
            this.playing = false;
          }
        }
        return b;
      }
    }
    return -1;
  }

  startSaveBlock(){}
  writeSaveByte(){}
  endSaveBlock(){}
}
class SubCPU8049 {
  constructor(tape, mem) {
    this.tape = tape;
    this.mem = mem;
    this.portA = 0x00;
    this.portB = 0xFF;
    this.portC = 0x86;
    this.ctrl = 0x00;
    this.layout = "jp";
    this.kanaActive = false;
    this.katakanaMode = false;
    this.r2hSelected = false;
    this.irqVec = 0;
    this.irqPending = false;
    this.pending06 = false;
    this.keyQueue = [];
    this.tapeReadMode = false;
    this.tapeWriteMode = false;
    this.tapeWriteNextByte = false;
    this.tapeTimer = 0;
    this.asked = false;
    this.waiting = 0;
    this.gap = 0;
    this.held = 0;
    this.KANA = {33:231,34:236,35:135,36:137,37:138,38:139,39:140,40:141,41:134,42:153,43:250,44:232,45:238,46:249,47:242,48:252,49:231,50:236,51:145,52:147,53:148,54:149,55:244,56:245,57:246,58:153,59:250,60:164,61:238,62:161,63:165,64:222,65:225,66:154,67:159,68:156,69:136,70:234,71:151,72:152,73:230,74:239,75:233,76:248,77:243,78:240,79:247,80:158,81:224,82:157,83:228,84:150,85:229,86:235,87:227,88:155,89:253,90:143,91:223,92:176,93:241,94:237,95:251,97:225,98:154,99:159,100:156,101:146,102:234,103:151,104:152,105:230,106:239,107:233,108:248,109:243,110:240,111:247,112:158,113:224,114:157,115:228,116:150,117:229,118:235,119:227,120:155,121:253,122:226,123:162,124:176,125:163,126:237};
  }
  reset() {
    this.portA = 0x00; this.portB = 0xFF; this.portC = 0x86;
    this.irqPending = false; this.pending06 = false; this.keyQueue = [];
    this.tapeReadMode = false; this.tapeWriteMode = false; this.tapeWriteNextByte = false;
    this.asked = false; this.waiting = 0; this.gap = 0; this.held = 0;
  }
  enqueueRaw(code, vec = 0x02) {
    const c = code & 0xFF;
    this.keyQueue.push({ vec, code: c });
    if (globalThis.notifySubKeyCode) globalThis.notifySubKeyCode(c, vec, 0);
  }
  enqueueKey(code) {
    if (code === 0xFA) return;
    const orig = code & 0xFF;
    if (code === 0x03) {
      this.keyQueue.push({ vec: 0x14, code: 0xFA });
      if (globalThis.notifySubKeyCode) globalThis.notifySubKeyCode(0x03, 0x14, orig);
      return;
    }
    const isFn = (orig >= 0xF0 && orig <= 0xF9);
    if (!isFn && this.kanaActive && !(this.layout === "jp" && this.r2hSelected) && this.KANA[orig]) {
      let c = (this.layout === "us" && orig === 41) ? 142 : this.KANA[orig];
      if (this.katakanaMode || this.layout === "us") {
        if (c >= 0x86 && c <= 0x9F) c += 0x20;
        else if (c >= 0xE0 && c <= 0xFD) c -= 0x20;
      }
      code = c;
    }
    const vec = isFn ? 0x14 : 0x02;
    this.keyQueue.push({ vec, code: code & 0xFF });
    if (globalThis.notifySubKeyCode) globalThis.notifySubKeyCode(code & 0xFF, vec, isFn ? 0 : orig);
  }
  enqueueP6Sequence(bytes) {
    for (let i = 0; i < bytes.length; i++) {
      const b = bytes[i] & 0xFF;
      if (b === 0x14 && i + 1 < bytes.length && bytes[i + 1] >= 1 && bytes[i + 1] <= 0x1F) {
        const c = bytes[++i] & 0xFF;
        this.keyQueue.push({ vec: 0x14, code: c });
        if (globalThis.notifySubKeyCode) globalThis.notifySubKeyCode(c, 0x14, 0);
      } else {
        this.keyQueue.push({ vec: 0x02, code: b });
        if (globalThis.notifySubKeyCode) globalThis.notifySubKeyCode(b, 0x02, 0);
      }
    }
  }
  readPort(p) {
    const q = p & 0x93;
    if (q === 0x90) {
      this.waiting = 0;
      this.irqPending = false;
      if (this.pending06) {
        this.pending06 = false;
        this.portA = this.held;
        this.portC |= 0x20;
        return 0x16;
      }
      this.portC &= ~0x20;
      return this.portA;
    }
    if (q === 0x92) {
      const intr = ((this.portC & 0x80) && (this.portC & 0x40)) || ((this.portC & 0x20) && (this.portC & 0x10));
      return (this.portC & 0xF7) | (intr ? 0x08 : 0);
    }
    return 0xFF;
  }
  writePort(p, v) {
    const q = p & 0x93;
    if (q === 0x90) this.processCommand(v);
    else if (q === 0x91) this.portB = v;
    else if (q === 0x92) {
      this.portC = (this.portC & 0xF0) | (v & 0x0F);
      this.mem.setCgMapped(!(v & 0x04));
    }
    else if (q === 0x93) {
      if (v & 0x80) {
        this.ctrl = v;
        this.portC = 0x80;
        this.mem.setCgMapped(true);
      } else {
        const bit = (v >> 1) & 7;
        if (v & 1) this.portC |= (1 << bit);
        else this.portC &= ~(1 << bit);
        if (bit === 2) this.mem.setCgMapped(!(v & 1));
      }
    }
  }
  processCommand(cmd) {
    if (this.tapeWriteNextByte) {
      this.tapeWriteNextByte = false;
      this.tape.writeSaveByte(cmd);
      return;
    }
    if (cmd === 0x06) { this.asked = true; return; }
    if (cmd === 0x19) { this.tape.motor = true; this.tapeReadMode = true; return; }
    if (cmd === 0x1A) {
      if (this.tape.motor) this.tape.motorOffCount = (this.tape.motorOffCount || 0) + 1;
      this.tape.motor = false; this.tapeReadMode = false; return;
    }
    if (cmd === 0x1D) { this.tape.readBaud = 600; return; }
    if (cmd === 0x1E) { this.tape.readBaud = 1200; return; }
    if (cmd === 0x3D) { this.tape.saveBaud = 600; return; }
    if (cmd === 0x3E) { this.tape.saveBaud = 1200; return; }
    if (cmd === 0x39) { this.tape.motor = true; this.tapeWriteMode = true; this.tape.startSaveBlock(); return; }
    if (cmd === 0x38) { this.tapeWriteNextByte = true; return; }
    if (cmd === 0x3A) {
      if (this.tape.motor) this.tape.motorOffCount = (this.tape.motorOffCount || 0) + 1;
      this.tape.motor = false; this.tapeWriteMode = false; this.tapeWriteNextByte = false; this.tape.endSaveBlock(); return;
    }
  }
  step(cycles) {
    if (this.gap > 0) this.gap -= cycles;
    if (this.waiting > 0) this.waiting -= cycles;

    if (this.asked && !this.irqPending && !(this.portC & 0x20)) {
      this.asked = false;
      this.portA = this.held;
      this.portC |= 0x20;
      this.pending06 = true;
      this.irqVec = 0x16;
      this.irqPending = true;
      return;
    }
    if (this.tapeReadMode) {
      const ready = !this.irqPending && !(this.portC & 0x20);
      const b = this.tape.stepReadCycles(cycles, ready);
      if (b >= 0) {
        this.portA = b;
        this.portC |= 0x20;
        this.pending06 = false;
        this.irqVec = 0x08;
        this.irqPending = true;
        return;
      }
    }
    if (this.keyQueue.length > 0 && this.gap <= 0 && !this.irqPending && !(this.portC & 0x20)) {
      const item = this.keyQueue.shift();
      this.portA = item.code;
      this.portC |= 0x20;
      this.pending06 = false;
      this.irqVec = item.vec;
      this.irqPending = true;
      this.gap = 40000;
    }
  }
}

/* 7. MAIN MACHINE BUS & EXECUTION LOOP */
class PC6001 {
  constructor() {
    this.mem = new MemoryMapper();
    this.vdg = new VDG(this.mem, null);
    this.psg = new PSG();
    this.tape = new TapeDeck();
    this.sub = new SubCPU8049(this.tape, this.mem);
    this.cpu = new Z80(this);
    this.timerCnt = 0;
    this.timerPending = false;
    this.timerEnabled = true;
    this.motorRelaySeen = false;
    this.lineCycles = 0;
    this.curLine = 0;
    this.fastTape = true;
    this.frameReady = false;
    const steal = parseFloat(new URLSearchParams(globalThis.location?.search || "").get("steal"));
    this.videoSteal = steal >= 0 && steal <= 0.8 ? steal : 592 / 910;
    this.running = false;
    this.paused = false;
    this.muted = false;
    this.tapeMonMode = "quiet";
    this.audioCtx = null;
    this.audioNode = null;
    this.sampleAcc = 0;
    this.peakLevel = 0;
    this.mainPeak = 0;
    this.tapePeak = 0;
  }
  read(addr) { return this.mem.read(addr); }
  write(addr, val) { this.mem.write(addr, val); }
  inPort(port) {
    const p = port & 0xFF;
    if ((p & 0xF0) === 0x90) return this.sub.readPort(p);
    if ((p & 0xF0) === 0xA0 && (p & 3) === 2) return this.psg.readData();
    if ((p & 0xF0) === 0xB0) return this.vdg.portB0;
    return 0xFF;
  }
  outPort(port, val) {
    const p = port & 0xFF;
    if ((p & 0xF0) === 0x90) this.sub.writePort(p, val);
    else if ((p & 0xF0) === 0xA0) {
      if ((p & 3) === 0) this.psg.writeAddr(val);
      else if ((p & 3) === 1) this.psg.writeData(val);
    } else if ((p & 0xF0) === 0xB0) {
      const wasEn = this.timerEnabled;
      this.vdg.portB0 = val;
      this.timerEnabled = !(val & 0x01);
      if (!wasEn && this.timerEnabled) this.timerCnt = 4096;
      if (!this.timerEnabled) this.timerPending = false;
      const relay = !!(val & 0x08);
      if (relay) this.motorRelaySeen = true;
      if (this.motorRelaySeen && (this.sub.tapeReadMode || this.sub.tapeWriteMode)) {
        if (this.tape.motor && !relay) this.tape.motorOffCount = (this.tape.motorOffCount || 0) + 1;
        this.tape.motor = relay;
      }
    } else if ((p & 0xF0) === 0x70) {
      this.mem.setCartReg(val & 0x0F);
    }
  }
  reset() {
    this.mem.reset();
    this.sub.reset();
    this.cpu.reset();
    this.timerCnt = 0;
    this.timerPending = false;
    this.timerEnabled = true;
    this.motorRelaySeen = false;
    this.lineCycles = 0;
    this.curLine = 0;
    this.sampleAcc = 0;
    this.frameReady = false;
  }
  chargeIrq(ack) {
    const c = ack + 1;
    this.sampleAcc -= c;
    this.timerCnt += c;
    this.lineCycles += c;
    this.sub.step(c);
  }
  stepCycles(target, forceStep = false) {
    if (this.paused && !forceStep) return;
    this.sampleAcc += target;
    const ntscLine = (3993600 * 910) / 14318181.8181818;
    while (this.sampleAcc >= 1) {
      const c = this.cpu.step();
      this.sampleAcc -= c;
      this.timerCnt += c;
      if (this.timerCnt >= 8192) {
        this.timerCnt -= 8192;
        if (this.timerEnabled) this.timerPending = true;
      }
      if (!this.timerEnabled) this.timerPending = false;
      this.sub.step(c);
      if (this.timerPending) {
        const ack = this.cpu.irq(0x06);
        if (ack > 0) { this.timerPending = false; this.chargeIrq(ack); }
      }
      if (this.sub.irqPending) {
        const ack = this.cpu.irq(this.sub.irqVec);
        if (ack > 0) {
          this.sub.irqPending = false;
          if (this.sub.irqVec === 0x16) this.sub.pending06 = false;
          this.chargeIrq(ack);
        }
      }
      this.lineCycles += c;
      const pal = this.vdg.isPal;
      const cyclesPerLine = pal ? 256 : ntscLine;
      if (this.lineCycles >= cyclesPerLine) {
        this.lineCycles -= cyclesPerLine;
        const totalLines = pal ? 312 : 262;
        const topBlank = pal ? 25 : 0;
        const vdgLine = this.curLine - topBlank;
        if (vdgLine >= 0 && vdgLine < this.vdg.H) {
          this.vdg.renderScanline(vdgLine);
        }
        if (vdgLine >= 12 && vdgLine < 204 && (this.sub.portC & 0x02)) {
          const stolen = cyclesPerLine * this.videoSteal;
          this.sampleAcc -= stolen;
          this.timerCnt += stolen;
          this.lineCycles += stolen;
          this.sub.step(stolen);
        }
        this.curLine = (this.curLine + 1) % totalLines;
        if (this.curLine === topBlank + this.vdg.H) this.frameReady = true;
      }
    }
  }
}

export {PC6001, Z80, PSG};
