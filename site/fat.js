// Create a data-only (not bootable) PC-98 2HD FAT12 floppy. No original game
// bytes are modified; the supplied files are copied to the image.
export const SECTOR=1024, TOTAL=77*2*8, ROOT=192, FAT_SECTORS=2;
export const ROOT_START=1+2*FAT_SECTORS, DATA_START=ROOT_START+ROOT*32/SECTOR;
export const CAPACITY=(TOTAL-DATA_START)*SECTOR;
export function dosName(name){
  if(typeof name!=='string'||!/^[-!#$%&'()@^_`{}~0-9A-Za-z\uFF61-\uFF9F]{1,8}(\.[-!#$%&'()@^_`{}~0-9A-Za-z\uFF61-\uFF9F]{1,3})?$/.test(name))throw new Error('8.3形式の英数字・半角カナファイル名のみ対応: '+name);
  const [base,ext='']=name.toUpperCase().split('.');
  // Half-width kana occupy one byte in DOS Shift-JIS, not UTF-8.
  return (base.padEnd(8,' ')+ext.padEnd(3,' ')).replace(/[\uFF61-\uFF9F]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xFF61+0xA1));
}
export function makeFat12(files){
  if(!Array.isArray(files)||files.length>ROOT)throw Error('ファイル数が多すぎます');
  const image=new Uint8Array(TOTAL*SECTOR), v=new DataView(image.buffer);
  const write=(off,s)=>{for(let i=0;i<s.length;i++)image[off+i]=s.charCodeAt(i)};
  image.set([0xeb,0x3c,0x90]);write(3,'PC98ISH ');
  v.setUint16(11,SECTOR,true);image[13]=1;v.setUint16(14,1,true);image[16]=2;v.setUint16(17,ROOT,true);
  v.setUint16(19,TOTAL,true);image[21]=0xfe;v.setUint16(22,FAT_SECTORS,true);v.setUint16(24,8,true);v.setUint16(26,2,true);
  image[38]=0x29;write(43,'PC98ISH    ');write(54,'FAT12   ');image[510]=0x55;image[511]=0xaa;image[1022]=0x55;image[1023]=0xaa;
  const fat=image.subarray(SECTOR,(1+FAT_SECTORS)*SECTOR);fat.set([0xfe,0xff,0xff]);
  function entry(c,n){const i=c+Math.floor(c/2);if(c%2){fat[i]=(fat[i]&15)|((n<<4)&240);fat[i+1]=n>>4}else{fat[i]=n&255;fat[i+1]=(fat[i+1]&240)|(n>>8)}}
  let cluster=2;const names=new Set();
  for(const [i,{name,data}] of files.entries()){
    const n=dosName(name);if(names.has(n))throw Error('ファイル名が重複: '+name);names.add(n);
    if(!(data instanceof Uint8Array))throw Error('無効なファイル');
    const count=Math.ceil(data.length/SECTOR);if(cluster+count>2+TOTAL-DATA_START)throw Error('2HDディスク容量を超えました');
    const pos=ROOT_START*SECTOR+i*32;write(pos,n);image[pos+11]=0x20;v.setUint16(pos+26,count?cluster:0,true);v.setUint32(pos+28,data.length,true);
    for(let j=0;j<count;j++){entry(cluster,count===j+1?0xfff:cluster+1);image.set(data.subarray(j*SECTOR,(j+1)*SECTOR),(DATA_START+cluster-2)*SECTOR);cluster++}
  }
  image.set(fat,(1+FAT_SECTORS)*SECTOR);return image;
}
