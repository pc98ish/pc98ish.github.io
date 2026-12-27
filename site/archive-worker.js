import {openArchive} from './archive-core.js';
import {MAX_ARCHIVE,PREVIEW_BYTES} from './archive-utils.js';
let archive=null;
self.onmessage=async({data:m})=>{
 try{
  if(m.type==='open'){
   await archive?.close();
   if(m.file.size>MAX_ARCHIVE)throw Error('書庫ファイルは64MBまでです。');
   archive=await openArchive(m.file.name,new Uint8Array(await m.file.arrayBuffer()));
   postMessage({type:'list',entries:archive.entries,total:archive.total});
  }else if(m.type==='preview'){
   const data=await archive.get(m.id),bytes=data.slice(0,PREVIEW_BYTES);
   postMessage({type:'preview',id:m.id,bytes,total:data.length},[bytes.buffer]);
  }else if(m.type==='download'){
   const data=await archive.get(m.id),bytes=data.slice();
   postMessage({type:'download',id:m.id,bytes},[bytes.buffer]);
  }else if(m.type==='zip'){
   const bytes=await archive.zip();postMessage({type:'zip',bytes},[bytes.buffer]);
  }
 }catch(e){postMessage({type:'error',message:e?.message||String(e),operation:m.type})}
};
