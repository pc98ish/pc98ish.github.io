import {makeFat12,CAPACITY,dosName} from './fat.js';
import {openArchive} from './archive-core.js';
import {chooseBootEntry,isDisk,isHard,diskName} from './disk-import.js';
import {chooseCommand,flatNames} from './game-catalog.js?v=0.1.26';
import {prepareJwc,JWC_COMMAND} from './jwc-floppy.js?v=0.1.26';
async function readAuxiliary(path){const r=await fetch(new URL(path,import.meta.url));if(!r.ok)throw Error('マウスドライバを取得できません');return new Uint8Array(await r.arrayBuffer())}
export async function parseFile(file,isBoot=false,gameId='',autoCommand=null,readAux=readAuxiliary){
 if(file.size>64*1024*1024)throw Error('64MB以下のファイルを選択してください');
 const bytes=new Uint8Array(await file.arrayBuffer()),filename=file.name;
 if(!isBoot&&/^FINAT100(?: \(\d+\))?\.(?:lzh|lha|zip)$/i.test(filename))throw Error('FINAT100はPC/AT版です。PC-98版のFINAL100を選択してください。');
 const disk=(name,data)=>({bytes:data,filename:diskName(name,data.length),kind:isHard(name)?'hdd':'fdd'});
 if(isDisk(filename)){if(isBoot&&isHard(filename))throw Error('フロッピー起動ディスクを選択してください');return disk(filename,bytes)}
 const archive=await openArchive(filename,bytes);
 try{
  if(isBoot){const e=chooseBootEntry(archive.entries);return disk(e.name,await archive.get(e.id))}
  if(gameId==='jwc'&&archive.entries.some(e=>e.name.toUpperCase()==='JW_CAD.LZH')){
   if(autoCommand&&autoCommand!==JWC_COMMAND)throw Error('Jw_cadの起動コマンドが一致しません');
   return await prepareJwc(archive,readAux);
  }
  const disks=archive.entries.filter(e=>isDisk(e.name));
  if(disks.length===1)return disk(disks[0].name,await archive.get(disks[0].id));
  if(disks.length>1)throw Error('書庫に複数のディスクがあります。ディスクを1枚ずつ選んでください。書庫ツール（?archive=1）で取り出せます。');
  if(archive.total>CAPACITY)throw Error('2HDディスク容量を超えました');
  const files=[];
  const paths=flatNames(archive.entries);
  for(const [i,e] of archive.entries.entries()){const name=paths[i];dosName(name);files.push({name,data:await archive.get(e.id)})}
  const commands=files.filter(f=>/\.(EXE|COM|BAT)$/i.test(f.name)).map(f=>f.name.toUpperCase());if(!commands.length)throw Error('実行ファイルが見つかりません');
  let command=autoCommand||chooseCommand(commands,gameId);
  if(autoCommand&&!commands.includes(autoCommand))throw Error('指定された実行ファイルが書庫にありません');
  if(!command){const val=prompt('実行ファイルを選択: '+commands.join(', '),commands[0]);if(val===null)throw Error('登録を中止しました');command=val.toUpperCase();if(!commands.includes(command))throw Error('書庫に含まれないファイル名です')}
  return {bytes:makeFat12(files),filename:'game.hdm',kind:'fdd',archive:true,command};
 }finally{await archive.close()}
}
