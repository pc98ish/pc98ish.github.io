// Shared archive-view helpers. All filenames and contents are untrusted data.
export const MAX_ARCHIVE=64*1024*1024, MAX_ENTRIES=512, PREVIEW_BYTES=64*1024;
export function archiveKind(name){
 const ext=String(name).toLowerCase();
 if(/\.(lzh|lha)$/.test(ext))return 'lzh';
 if(/\.zip$/.test(ext))return 'zip';
 throw Error('LZH / LHA / ZIP ファイルを選んでください。');
}
export function checkSize(size,total=0){
 if(!Number.isSafeInteger(size)||size<0||size>MAX_ARCHIVE||total+size>MAX_ARCHIVE)
  throw Error('解凍後の合計容量は64MBまでです。');
 return total+size;
}
export function downloadName(name){
 let result=String(name).replace(/\\/g,'/').split('/').pop().replace(/[\x00-\x1f\x7f<>:"|?*]/g,'_').replace(/[. ]+$/g,'');
 return result && !/^\.+$/.test(result)?result:'file';
}
export function zipPath(name){
 const norm=String(name).replace(/\\/g,'/');
 if(norm.startsWith('/')||/^[a-z]:/i.test(norm))throw Error('安全でない絶対パスを含むためZIP保存できません。個別保存してください。');
 const parts=norm.split('/');
 if(parts.some(p=>!p||p==='.'||p==='..'))throw Error('安全でないフォルダ名を含むためZIP保存できません。個別保存してください。');
 const safe=parts.map(downloadName);
 if(safe.some(p=>p.toLowerCase()==='__proto__'))throw Error('安全でないファイル名を含むためZIP保存できません。個別保存してください。');
 return safe.join('/');
}
export function byteSize(n){
 if(n<1024)return n+' B';
 if(n<1048576)return (n/1024).toFixed(1)+' KB';
 return (n/1048576).toFixed(1)+' MB';
}
export function looksBinary(bytes,name=''){
 if(/\.(exe|com|obj|bin|sys|dll|hdi|hdm|d88|fdi|img|nhd|zip|lzh|lha|bmp|png|gif|jpe?g|wav|mid)$/i.test(name))return true;
 if(bytes.length>=2&&((bytes[0]===255&&bytes[1]===254)||(bytes[0]===254&&bytes[1]===255)))return false;
 const sample=bytes.subarray(0,4096);let controls=0;
 for(const v of sample){if(v===0)return true;if(v<32&&![9,10,12,13,26].includes(v))controls++}
 return sample.length>0&&controls/sample.length>0.035;
}
export function autoEncoding(bytes){
 if(bytes.length>=2&&bytes[0]===255&&bytes[1]===254)return 'utf-16le';
 if(bytes.length>=2&&bytes[0]===254&&bytes[1]===255)return 'utf-16be';
 try{new TextDecoder('utf-8',{fatal:true}).decode(bytes,{stream:true});return 'utf-8'}catch{return 'shift_jis'}
}
export function decodeText(bytes,encoding='auto'){
 const actual=encoding==='auto'?autoEncoding(bytes):encoding;
 let end=bytes.length;
 if(!actual.startsWith('utf-16'))while(end&&bytes[end-1]===0x1a)end--;
 return {encoding:actual,text:new TextDecoder(actual).decode(bytes.subarray(0,end)).replace(/\x1a+$/,'')};
}
export function hexDump(bytes,limit=4096){
 const out=[];
 for(let i=0;i<Math.min(bytes.length,limit);i+=16){
  const row=[...bytes.subarray(i,Math.min(i+16,limit))];
  out.push(i.toString(16).padStart(8,'0').toUpperCase()+'  '+row.map(x=>x.toString(16).padStart(2,'0').toUpperCase()).join(' ').padEnd(47)+'  '+row.map(x=>x>=32&&x<127?String.fromCharCode(x):'.').join(''));
 }
 return out.join('\n');
}
