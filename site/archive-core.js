import {archiveKind,checkSize,MAX_ARCHIVE,MAX_ENTRIES,zipPath} from './archive-utils.js';

export async function openArchive(name,bytes){
 if(bytes.length>MAX_ARCHIVE)throw Error('書庫ファイルは64MBまでです。');
 const entries=[];let total=0,reader=null;
 try{
  if(archiveKind(name)==='lzh'){
   const {LhaReader,Uint8ArrayReader,Uint8ArrayWriter}=await import('./deps/lhats/index.js');
   reader=new LhaReader(new Uint8ArrayReader(bytes),{filenameDecoder:b=>new TextDecoder('shift_jis').decode(b)});
   for(const e of await reader.getEntries()){
    if(e.directory)continue;
    if(entries.length>=MAX_ENTRIES)throw Error('書庫内のファイルは512件までです。');
    const size=Number(e.uncompressedSize);total=checkSize(size,total);
    entries.push({name:e.filename,size,load:()=>e.getData(new Uint8ArrayWriter())});
   }
  }else{
   const {unzipSync}=await import('./deps/fflate.js');
   let count=0;const names=new Set();
   const files=unzipSync(bytes,{filter:f=>{
    if(f.name.endsWith('/'))return false;
    if(++count>MAX_ENTRIES)throw Error('書庫内のファイルは512件までです。');
    if(f.name==='__proto__')throw Error('対応していないファイル名が含まれています。');
    if(names.has(f.name))throw Error('同じ名前のファイルが複数あります。');
    names.add(f.name);total=checkSize(f.originalSize,total);return true;
   }});
   for(const [name,data] of Object.entries(files))entries.push({name,size:data.length,load:()=>data});
  }
  const get=async id=>{
   if(!Number.isInteger(id)||!entries[id])throw Error('ファイルが見つかりません。');
   const e=entries[id],data=await e.load();
   if(!(data instanceof Uint8Array)||data.length!==e.size)throw Error('解凍したサイズが一致しません。書庫が破損している可能性があります。');
   return data;
  };
  return {
   entries:entries.map((e,id)=>({id,name:e.name,size:e.size})),total,
   get,
   async zip(){
    const {zipSync}=await import('./deps/fflate.js');const files=Object.create(null),seen=new Set();
    // Validate all paths before allocating decompressed entries; never silently overwrite a file.
    const paths=entries.map(e=>{const p=zipPath(e.name),key=p.toLowerCase();if(seen.has(key))throw Error('同じ名前のファイルが複数あるためZIP保存できません。個別保存してください。');seen.add(key);return p});
    for(let i=0;i<entries.length;i++)files[paths[i]]=await get(i);
    return zipSync(files,{level:0});
   },
   async close(){await reader?.close()}
  };
 }catch(e){await reader?.close();throw e}
}
