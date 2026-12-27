export const isDisk=name=>/\.(?:fdi|d88|hdm|img|hdi|nhd|hdd|thd|2hd)$/i.test(name);
export const isHard=name=>/\.(?:hdi|nhd|hdd|thd)$/i.test(name);
export const TWO_HD=1261568;
export function diskName(name,size){
 const leaf=name.replace(/\\/g,'/').split('/').pop();
 return size===TWO_HD&&/\.img$/i.test(leaf)?leaf.replace(/\.img$/i,'.hdm'):leaf;
}
export function chooseBootEntry(entries){
 const candidates=entries.filter(e=>isDisk(e.name)&&!isHard(e.name));
 const known=candidates.find(e=>/(^|[\\/])fd98_2hd\.img$/i.test(e.name)&&e.size===TWO_HD);
 if(known)return known;
 if(candidates.length===1)return candidates[0];
 const twoHD=candidates.filter(e=>e.size===TWO_HD&&/\.(img|hdm|2hd)$/i.test(e.name));
 if(twoHD.length===1)return twoHD[0];
 throw Error(candidates.length?'書庫に複数の起動ディスクがあります。2HD版のディスクだけを選んでください。':'FreeDOSの起動ディスクが見つかりません。ダウンロードしたFreeDOSのZIPそのものを選んでください。');
}
