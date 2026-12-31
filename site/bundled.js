// The built-in library uses unchanged, licensed upstream program files.
export const bundled = {
 neon: {title:'NEON PASS', disk:'neon.x68', engine:'x68000', autoDisk:true},
 nova: {title:'Nova Defense', disk:'nova.am68', engine:'amiga', autoDisk:true, permission:'Chris Collins, MIT, adapted for PC98ish (m68k/NOVA.txt)' },
 blocks: {title:'BLOCKS 98', disk:'blocks.dsk', engine:'apple2', autoDisk:true},
 orbit: {title:'ORBIT TAIL', disk:'orbit.dsk', engine:'apple2', autoDisk:true},
 prism: {title:'PRISM BREAK', disk:'prism.dsk', engine:'apple2', autoDisk:true},
 microef: {title:'Micro E-Forest', disk:'elks.hdm', data:'microef.bas', startup:'microef', keys:{ArrowUp:'Digit8',ArrowDown:'Digit2',ArrowLeft:'Digit4',ArrowRight:'Digit6',KeyZ:'KeyA',KeyX:'KeyQ',Space:'Enter'}},
 freedos: {title:'FreeDOS(98)',disk:'freedos-work.hdm'},
 elks: {title:'ELKS PC-98',disk:'elks.hdm'},
 basic: {title:'ELKS BASIC',disk:'elks.hdm',startup:'basic'},
 starchase: {title:'Star Chase', disk:'starchase.hdm', autoDisk:true},
 numberdash: {title:'Number Dash', disk:'numberdash.hdm', autoDisk:true},
 hello98: {title:'HelloWorld-PC98',disk:'hello98.hdm'}
};
export function startupCommand(mode,stage,screen) {
 const line=screen.trimEnd().split(/\r?\n/).pop()?.trim()||'';
 if(stage===0&&/login:\s*$/i.test(line))return 'root\n';
 if(!mode)return null;
 if(stage===1&&/[#$>]$/.test(line))return mode==='microef'?'mount -t msdos /dev/fd1 /mnt\n':'basic\n';
 if(mode==='microef'&&stage===2&&/[#$>]$/.test(line))return 'basic /mnt/microef\n';
 if(mode==='microef'&&stage===3&&/ELKS BASIC/i.test(screen)&&/Ok/i.test(screen))return 'RUN\n';
 return null;
}

