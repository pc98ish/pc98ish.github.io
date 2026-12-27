// Rebuild a minimal FreeDOS(98) image from the pinned author's distribution.
// No unrelated utilities are redistributed. Binary kernel, shell, XMS driver,
// boot sector, license and credits are byte-identical to the original.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {unzipSync} from '../public/deps/fflate.js';
import {makeFat12} from '../site/fat.js';
const [release,driverSource]=process.argv.slice(2);
if(!release||!driverSource)throw Error('Usage: make-freedos.mjs release.zip fdxms286-source.zip');
const hash=b=>createHash('sha256').update(b).digest('hex');
const disk=unzipSync(new Uint8Array(readFileSync(release)))['fd98_2hd.img'];
if(hash(disk)!=='4798d73fc51071e651b853ab30d5b9690db99c7964f546af4907d5f78af3ee38')throw Error('Unexpected FreeDOS 2HD image');
const v=new DataView(disk.buffer,disk.byteOffset,disk.byteLength);
const ss=v.getUint16(11,true),spc=disk[13],rs=v.getUint16(14,true),nf=disk[16],nr=v.getUint16(17,true),fs=v.getUint16(22,true),root=(rs+nf*fs)*ss,base=root+Math.ceil(nr*32/ss)*ss,fat=disk.subarray(rs*ss,(rs+fs)*ss);
if(ss!==1024||spc!==1||rs!==1||nf!==2||nr!==192||fs!==2)throw Error('Unexpected disk geometry');
function read(name){
 const [n,x='']=name.split('.'),dos=n.padEnd(8,' ')+x.padEnd(3,' ');
 for(let i=0;i<nr;i++){
  const p=root+i*32;if(new TextDecoder().decode(disk.subarray(p,p+11))!==dos)continue;
  let c=v.getUint16(p+26,true),size=v.getUint32(p+28,true),data=new Uint8Array(size),off=0;const seen=new Set();
  while(off<size){
   if(c<2||c>=0xff8||seen.has(c))throw Error('Corrupted chain '+name);seen.add(c);
   const at=base+(c-2)*ss*spc,part=disk.subarray(at,at+Math.min(size-off,ss*spc));if(!part.length)throw Error('Corrupted cluster');
   data.set(part,off);off+=part.length;const q=c+Math.floor(c/2),next=fat[q]|(fat[q+1]<<8);c=c%2?next>>4:next&4095;
  }return data;
 }throw Error('Missing file '+name)
}
const names=['KERNEL.SYS','COMMAND.COM','FDXMS286.SYS','FDCONFIG.SYS','AUTOEXEC.BAT','COPYING','READMEJA.TXT'];
const files=names.map(name=>({name,data:read(name)}));
const driver=unzipSync(new Uint8Array(readFileSync(driverSource)))['bin/nec98/FDXMS286.SYS'];
if(!driver||hash(driver)!==hash(read('FDXMS286.SYS')))throw Error('XMS binary does not match its source distribution');
const image=makeFat12(files);image.set(disk.subarray(0,1024));
mkdirSync('public/bundled',{recursive:true});
writeFileSync('public/bundled/freedos.hdm',image);
writeFileSync('public/bundled/FreeDOS-COPYING.txt',read('COPYING'));
writeFileSync('public/bundled/FreeDOS-READMEJA.txt',new TextDecoder('shift_jis').decode(read('READMEJA.TXT')));
console.log('Minimal FreeDOS disk built with kernel, shell and 286 XMS driver');
