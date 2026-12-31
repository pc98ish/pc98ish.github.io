"""Extract worker-compatible portions of f-fix/pc6001js 0418c59939a36aa5dd762a7a4d347681066e8e92."""
from pathlib import Path
import sys
root=Path(sys.argv[1])
lines=(root/'pc6001js.html').read_text().splitlines()
def part(a,b): return '\n'.join(s.rstrip() for s in lines[a-1:b])+'\n'
core=part(434,569)+"""    this.mem=mem;
    this.W=320; this.H=216;
    this.buf32=new Uint32Array(this.W*this.H);
"""+part(585,636)+part(643,876)+'}\n'+part(958,1516)+part(1571,1625)+part(1838,1888)+"""
  startSaveBlock(){}
  writeSaveByte(){}
  endSaveBlock(){}
}
"""+part(2091,2340).split('  coldPowerCycle()')[0]+part(2519,2575)
core=core.replace('document.getElementById("crt")','null').replace('window.', 'globalThis.')
core=core.replace('if (addr < 0x8000) this.memWait++','if (!this.bus.msx && addr < 0x8000) this.memWait++')
Path('site/z80/core.js').write_text('/*\n'+(root/'LICENSE').read_text().strip()+'\nAdapted for PC98ish. See scripts/extract-p6.py.\n*/\n'+core+'\nexport {PC6001, Z80, PSG};\n')
