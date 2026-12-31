import {bundled} from './bundled.js?v=0.1.88';
import {t} from './i18n.js?v=0.1.88';
import {makeFat12,CAPACITY,dosName} from './fat.js';
import {openArchive} from './archive-core.js';
import {chooseBootEntry,isDisk,isHard,diskName,archiveDiskEntries} from './disk-import.js';
import {chooseCommand,flatNames} from './game-catalog.js?v=0.1.88';
import {prepareJwc,JWC_COMMAND} from './jwc-floppy.js?v=0.1.88';
import {pcatArchive,pcatCommand,pcatPaths,makePcatBundle} from './pcat-support.js?v=0.1.88';
async function readAuxiliary(path){const r=await fetch(new URL(path,import.meta.url));if(!r.ok)throw Error('マウスドライバを取得できません');return new Uint8Array(await r.arrayBuffer())}
export async function parseFile(file,isBoot=false,gameId='',autoCommand=null,readAux=readAuxiliary,platform='auto'){
 if(file.size>64*1024*1024)throw Error('64MB以下のファイルを選択してください');
 const bytes=new Uint8Array(await file.arrayBuffer()),filename=file.name;
 const spec=bundled[gameId];
 if(!isBoot&&['amiga','x68000'].includes(spec?.engine)&&filename===spec.disk&&bytes.length&&bytes.length<=0x30000)
  return {bytes,filename,kind:'program',engine:spec.engine};
 if(!isBoot&&(platform==='msx'||platform==='pc6001'||/\.(rom|mx1|p6rom|p6)$/i.test(filename))){
  const p6=platform==='pc6001'||(platform==='auto'&&/\.(p6rom|p6)$/i.test(filename));
  if(platform==='pcat'||platform==='apple2')throw Error('登録する機種を確認してください');
  if(p6&&/\.p6$/i.test(filename)){
   if(bytes.length<20||bytes.length>32768||!bytes.subarray(0,10).every(b=>b===211))
    throw Error('PC-6001 の BASIC 用 .p6 テープを選択してください');
   return {bytes,filename,kind:'tape',engine:'pc6001'};
  }
  const limit=p6?16384:32768;
  const start=bytes[2]|bytes[3]<<8;
  if(!(p6?/\.(rom|p6rom)$/i:/\.(rom|mx1)$/i).test(filename)||bytes[0]!==65||bytes[1]!==66||
     ![8192,16384,32768].includes(bytes.length)||bytes.length>limit||start<16384||start>=16384+limit)
   throw Error(p6?'PC-6001 用 ROM（8・16 KB）を選択してください':'MSX1 用 ROM（8・16・32 KB）を選択してください');
  return {bytes,filename,kind:'cart',engine:p6?'pc6001':'msx'};
 }
 const apple=/\.(dsk|do|po)$/i.exec(filename);
 if(!isBoot&&(platform==='apple2'||apple)){
  if(platform==='pcat'||!apple||bytes.length!==143360)
   throw Error('Apple II: 140 KB (.dsk / .do / .po)');
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
  // Keep the control preset across saves, even when the disk contents change.
  const controls=hash==='1bf1b21d1b88ea64a952b51778c3e2774318139005ae8df2bbf7e8a4efe376f0'?'ajkl':null;
  return {bytes,filename,kind:'fdd',engine:'apple2',appleControls:controls,format:apple[1].toLowerCase()==='po'?'po':'do'};
 }
 const pcat=!isBoot&&(pcatArchive(filename)||platform==='pcat');
 const disk=(name,data)=>({bytes:data,filename:diskName(name,data.length),kind:isHard(name)?'hdd':'fdd'});
 if(pcat&&isDisk(filename))throw Error('PC/ATは現在LZH・ZIPのDOSソフトに対応しています');
 if(isDisk(filename)){if(isBoot&&isHard(filename))throw Error('フロッピー起動ディスクを選択してください');return disk(filename,bytes)}
 const archive=await openArchive(filename,bytes);
 try{
  if(isBoot){const e=chooseBootEntry(archive.entries);return disk(e.name,await archive.get(e.id))}
  if(gameId==='jwc'&&archive.entries.some(e=>e.name.toUpperCase()==='JW_CAD.LZH')){
   if(autoCommand&&autoCommand!==JWC_COMMAND)throw Error('Jw_cadの起動コマンドが一致しません');
   return await prepareJwc(archive,readAux);
  }
  const disks=archiveDiskEntries(archive.entries);
  if(pcat&&disks.length)throw Error('PC/ATのディスクイメージはまだ未対応です');
  if(disks.length===1)return disk(disks[0].name,await archive.get(disks[0].id));
  if(disks.length>1)throw Error('書庫に複数のディスクがあります。ディスクを1枚ずつ選んでください。書庫ツール（?archive=1）で取り出せます。');
  if(!pcat&&archive.total>CAPACITY)throw Error('2HDディスク容量を超えました');
  const files=[];
  const paths=(pcat&&pcatPaths(archive.entries,filename))||flatNames(archive.entries);
  for(const [i,e] of archive.entries.entries()){const name=paths[i];if(!pcat)dosName(name);files.push({name,data:await archive.get(e.id)})}
  const commands=files.filter(f=>!f.name.includes('/')&&/\.(EXE|COM|BAT)$/i.test(f.name)).map(f=>f.name.toUpperCase());if(!commands.length)throw Error('実行ファイルが見つかりません');
  let command=autoCommand||pcatCommand(filename)||chooseCommand(commands,gameId);
  if(command&&!commands.includes(command))throw Error('指定された実行ファイルが書庫にありません');
  if(!command){const val=prompt(t('実行ファイルを選択: ')+commands.join(', '),commands[0]);if(val===null)throw Error('登録を中止しました');command=val.toUpperCase();if(!commands.includes(command))throw Error('書庫に含まれないファイル名です')}
  if(pcat)return {bytes:await makePcatBundle(files,command),filename:'game.jsdos',kind:'pcat',engine:'pcat',archive:true,command};
  return {bytes:makeFat12(files),filename:'game.hdm',kind:'fdd',archive:true,command};
 }finally{await archive.close()}
}

