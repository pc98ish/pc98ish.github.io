export const isDisk=name=>/\.(?:fdi|d88|hdm|img|hdi|nhd|hdd|thd|2hd)$/i.test(name);
export const isHard=name=>/\.(?:hdi|nhd|hdd|thd)$/i.test(name);
export const TWO_HD=1261568;
// .IMG is also a common DOS game graphics extension. A program archive
// may contain .IMG resources; only known raw floppy sizes are disk candidates.
// An image-only archive remains eligible for the original disk import path.
const rawFloppySizes=new Set([163840,184320,327680,368640,655360,737280,819200,1228800,TWO_HD,1474560,1720320,2949120]);
export function archiveDiskEntries(entries){
 const hasProgram=entries.some(e=>/\.(exe|com|bat)$/i.test(e.name));
 return entries.filter(e=>isDisk(e.name)&&(!hasProgram||!/\.img$/i.test(e.name)||rawFloppySizes.has(e.size)));
}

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
