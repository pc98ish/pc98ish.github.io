// Distribute the original, unmodified archives. Install selected members on
// the user's own A: disk in memory; the B: work disk is never modified here.
import {makeFat12} from './fat.js';
import {readRoot} from './folder-sync.js';
import {openArchive} from './archive-core.js';
export const workstationPackages=[
 {file:'elb98194.lzh',sha256:'f75209cd6416527ec89df082e4ac789d848680c5451f8dd72fa5ed7295187446',size:518507,files:['EXEC/ELBAS98.EXE','EXEC/RUN98NF.EXE','EXEC/ELB_ERRJ.TXT','EXEC/ELB_ERRE.TXT','EXEC/RUN_ERRJ.TXT','EXEC/RUN_ERRE.TXT','ELB_194.TXT']},
 {file:'fd98_313.lzh',sha256:'2a542d624a8a0a2c696989d9dba481411371a05c207dac7a25c5d3a01ddef563',size:68286,files:['FD.COM','FD98.COM','FD.DOC','FD.CFG','FDCUST2.COM','FDCUST2.DOC','FD98_313.DOC','FDEMS101.LZH']},
 {file:'calp200a.lzh',sha256:'6c7ffc3a371e8bd75c0daf5e53a9a3e4f66f267bdcf28dfaa9e6a8261e78ec43',size:158664,files:['CALPET.EXE','CALPET.HLP','MONO.CFG','VERUP.DOC']}
];
const ascii=s=>new TextEncoder().encode(s.replace(/\n/g,'\r\n')+'\r\n');
export function installWorkstation(boot,extras){
 const files=readRoot(boot).filter(f=>f.name!=='MENU.BAT');
 files.push(...extras);
 const add=(name,s)=>files.push({name,data:ascii(s)});
 add('MENU.BAT','@ECHO OFF\nA:\nCLS\nECHO PC98ish - FreeDOS(98)\nECHO.\nECHO 1. EL_BASIC           BASIC\nECHO 2. VZ Editor          TEXT EDITOR\nECHO 3. FD                 FILE MANAGER\nECHO 4. CALPET             SPREADSHEET\nECHO 0. DOS                COMMAND PROMPT\nECHO.\nECHO Type a number then Enter. Work files: B:\\');
 add('1.BAT','@ECHO OFF\nB:\nECHO EL_BASIC compiler - create .BAS files with VZ\nECHO VZ TEST.BAS\nECHO ELBAS98 TEST.BAS\nECHO RUN98NF TEST.ELB\nECHO Type A:\\MENU to return to menu.');
 add('3.BAT','@ECHO OFF\nB:\nA:\\FD.COM\nA:\nCALL A:\\MENU.BAT');
 // CALPET keeps its help/config in A:, work files can be selected on B:.
 add('4.BAT','@ECHO OFF\nB:\nA:\\CALPET.EXE T/B\nA:\nCALL A:\\MENU.BAT');
 const image=makeFat12(files);image.set(boot.subarray(0,1024));return image;
}
export async function assembleWorkstation(boot,load){
 const extras=[];
 for(const pkg of workstationPackages){
  const bytes=await load('workstation/'+pkg.file);
  if(bytes.length!==pkg.size)throw Error(pkg.file+' size mismatch');
  const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  if(sha!==pkg.sha256)throw Error(pkg.file+' checksum mismatch');
  const a=await openArchive(pkg.file,bytes);
  try{for(const path of pkg.files){
   const e=a.entries.find(e=>e.name.replace(/\\/g,'/').toUpperCase()===path);
   if(!e)throw Error(pkg.file+' missing '+path);
   extras.push({name:path.split('/').pop(),data:await a.get(e.id)});
  }}finally{await a.close()}
 }
 return installWorkstation(boot,extras);
}
