// Connect an explicitly chosen real directory to the Jw_cad FAT12 data disk.
// Only ordinary DOS 8.3 root-level drawing files are copied.
import {dosName,SECTOR,TOTAL,ROOT,FAT_SECTORS,ROOT_START,DATA_START,makeFat12} from './fat.js';
export const drawingName=name=>typeof name==='string'&&/^[A-Z0-9_!#$%&'()@^~\x60{}-]{1,8}\.(JWC|DXF|JWK)$/i.test(name)&&! /^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])\./i.test(name);
// DOS working folders allow ordinary ASCII 8.3 files, but no devices.
export const workFileName=name=>typeof name==='string'&&/^[A-Z0-9_!#$%&'()@^~\x60{}-]{1,8}(\.[A-Z0-9_!#$%&'()@^~\x60{}-]{1,3})?$/i.test(name)&&! /^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/i.test(name);
export const workFiles=image=>readRoot(image).filter(f=>workFileName(f.name));
export const sameBytes=(a,b)=>a instanceof Uint8Array&&b instanceof Uint8Array&&a.length===b.length&&a.every((v,i)=>v===b[i]);
export function readRoot(image){
 if(!(image instanceof Uint8Array)||image.length!==TOTAL*SECTOR)throw Error('対応する2HDディスクではありません');
 const v=new DataView(image.buffer,image.byteOffset,image.byteLength);
 if(v.getUint16(11,true)!==SECTOR||image[13]!==1||v.getUint16(14,true)!==1||image[16]!==2||v.getUint16(17,true)!==ROOT||v.getUint16(19,true)!==TOTAL||v.getUint16(22,true)!==FAT_SECTORS)throw Error('対応するFAT12形式ではありません');
 const fat=image.subarray(SECTOR,(1+FAT_SECTORS)*SECTOR),fat2=image.subarray((1+FAT_SECTORS)*SECTOR,ROOT_START*SECTOR);
 if(!sameBytes(fat,fat2))throw Error('書き込み中のディスクです');
 const decoder=new TextDecoder('ascii'),result=[],names=new Set(),used=new Set();
 const next=c=>{const i=c+Math.floor(c/2);return c%2?(fat[i]>>4)|(fat[i+1]<<4):fat[i]|((fat[i+1]&15)<<8)};
 for(let i=0;i<ROOT;i++){
  const pos=ROOT_START*SECTOR+i*32,first=image[pos],attr=image[pos+11];if(!first)break;
  if(first===0xe5||attr===0x0f||attr&8)continue;
  if(attr&16)throw Error('サブフォルダのあるディスクは同期対象外です');
  const base=decoder.decode(image.subarray(pos,pos+8)).trimEnd(),ext=decoder.decode(image.subarray(pos+8,pos+11)).trimEnd(),name=base+(ext?'.'+ext:'');
  dosName(name);if(names.has(name))throw Error('ディスク内のファイル名が重複しています');names.add(name);
  const size=v.getUint32(pos+28,true),count=Math.ceil(size/SECTOR);if(count>TOTAL-DATA_START)throw Error('不正なファイルサイズ');
  let cluster=v.getUint16(pos+26,true);const data=new Uint8Array(size);
  for(let j=0;j<count;j++){
   if(cluster<2||cluster>=TOTAL-DATA_START+2||used.has(cluster))throw Error('不正なFATチェーン');
   used.add(cluster);const off=(DATA_START+cluster-2)*SECTOR;
   data.set(image.subarray(off,off+Math.min(SECTOR,size-j*SECTOR)),j*SECTOR);cluster=next(cluster);
  }
  if(count&&cluster<0xff8)throw Error('書き込み中のファイルです');
  result.push({name,data});
 }
 return result;
}
export function drawings(image){return readRoot(image).filter(f=>drawingName(f.name))}
async function existingFile(dir,name){
 try{return await dir.getFileHandle(name)}catch(e){if(e.name==='NotFoundError')return null;throw e}
}
async function readHandle(handle){const f=await handle.getFile();if(f.size>TOTAL*SECTOR)throw Error('外部ファイルが大きすぎます');return new Uint8Array(await f.arrayBuffer())}
// Never overwrite an independently changed real file, never delete a real file.
export async function exportDrawings(dir,files,known,accept=drawingName){
 const conflicts=[],written=[],actual=new Map(),duplicates=new Set();
 for await(const [name,handle] of dir.entries()){const key=name.toUpperCase();if(actual.has(key))duplicates.add(key);actual.set(key,{name,handle})}
 for(const {name,data} of files){
  if(!accept(name))continue;
  if(duplicates.has(name.toUpperCase())){conflicts.push(name);continue}
  const match=actual.get(name.toUpperCase());if(match&&match.handle.kind!=='file'){conflicts.push(name);continue}
  const present=match?.handle||await existingFile(dir,name);
  if(present){
   const old=await readHandle(present);
   if(sameBytes(old,data)){known.set(name,data);continue}
   if(!sameBytes(known.get(name),old)){conflicts.push(name);continue}
  }
  const handle=present||await dir.getFileHandle(name,{create:true});
  const writable=await handle.createWritable();
  try{await writable.write(data);await writable.close()}catch(e){try{await writable.abort()}catch{}throw e}
  known.set(name,data);written.push(name);
 }
 return {conflicts,written};
}
// Import new external drawing names on startup; preserve any differing virtual copy.
export async function importNewDrawings(dir,image,accept=drawingName){
 const files=readRoot(image),byName=new Map(files.map(f=>[f.name.toUpperCase(),f])),conflicts=[],known=new Map();let added=0;
 for await(const [name,handle] of dir.entries()){
  if(handle.kind!=='file'||!accept(name))continue;
  const key=name.toUpperCase(),data=await readHandle(handle),old=byName.get(key);
  if(old){if(sameBytes(old.data,data))known.set(key,data);else conflicts.push(key);continue}
  const item={name:key,data};files.push(item);byName.set(key,item);known.set(key,data);added++;
 }
 return {bytes:added?makeFat12(files):image,known,conflicts,added};
}
// Handles are stored separately from the software catalog.
export async function folderSetting(value,key='jwc'){
 const db=await new Promise((resolve,reject)=>{const q=indexedDB.open('pc98ish-folder-v1',1);q.onupgradeneeded=()=>q.result.createObjectStore('settings');q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error)});
 try{return await new Promise((resolve,reject)=>{const t=db.transaction('settings',value===undefined?'readonly':'readwrite'),s=t.objectStore('settings'),q=value===undefined?s.get(key):value===null?s.delete(key):s.put(value,key);t.oncomplete=()=>resolve(q.result);t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error)})}finally{db.close()}
}
