export function validateFiles(files){
 if(!files.length||files.length>48)throw Error('一度に1〜48ファイルを選択してください。');
 let total=0;
 for(const f of files){
  if(!/\.(lzh|lha|zip|hdm|fdi|d88|img|hdi|nhd|hdd|thd|2hd|dsk|do|po|rom|mx1|p6rom|p6)$/i.test(f.name))throw Error('未対応のファイル形式: '+f.name);
  if(f.size<1||f.size>64*1024*1024||(total+=f.size)>128*1024*1024)throw Error('ファイルは各64MB・合計128MBまでです。');
 }
}
async function inbox(){
 return new Promise((resolve,reject)=>{const r=indexedDB.open('pc98ish-share-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('inbox');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
}
export async function storeSharedFiles(files){
 validateFiles(files);const db=await inbox(),token=crypto.randomUUID();
 try{await new Promise((resolve,reject)=>{const t=db.transaction('inbox','readwrite'),s=t.objectStore('inbox');s.clear();s.put(files,token);t.oncomplete=resolve;t.onabort=()=>reject(t.error);t.onerror=()=>reject(t.error)})}finally{db.close()}
 return token;
}
export async function takeSharedFiles(token){
 const db=await inbox();
 try{return await new Promise((resolve,reject)=>{const t=db.transaction('inbox','readwrite'),s=t.objectStore('inbox'),r=s.get(token);let files=[];r.onsuccess=()=>{files=r.result||[];s.delete(token)};t.oncomplete=()=>resolve(files);t.onabort=()=>reject(t.error);t.onerror=()=>reject(t.error)})}finally{db.close()}
}
