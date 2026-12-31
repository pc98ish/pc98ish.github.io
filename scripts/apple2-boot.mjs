// Run the boot track on the same 6502 implementation as the player.
// Simulate the Disk II ROM's sector load, keyboard latch and video RAM.
import {CPU6502} from '../site/apple2-worker.js';
const palette=[0,0xd92765,0x3224a3,0xca46ef,0x097148,0x565656,0x287bff,0x74acff,
 0x804000,0xff7900,0xaaaaaa,0xffa9dc,0x30dc53,0xffdf39,0x40f2cc,0xffffff];
const row=y=>1024+(y&7)*128+(y>>3)*40;
export function probeAppleDisk(bytes,title){
 const order=[0,7,14,6,13,5,12,4,11,3,10,2,9,1,8,15];
 if(bytes.length!==143360||!bytes[0]||bytes[0]>16)throw Error('Invalid boot track');
 const switches=new Set();
 const ram=new Uint8Array(65536),cpu=new CPU6502();
 for(let i=0;i<bytes[0];i++)ram.set(bytes.subarray(order[i]*256,order[i]*256+256),2048+256*i);
 cpu.addPageHandler({start:()=>0,end:()=>255,
  read(page,offset){
   const a=page*256+offset;
   if(a>=0xc050&&a<=0xc057)switches.add(a);
   if(a===0xc010)ram[0xc000]=0;
   return ram[a];
  },
  write(page,offset,v){ram[page*256+offset]=v}
 });
 cpu.setPC(2049);cpu.stepCycles(500000);
 if(![0xc050,0xc053,0xc054,0xc056].every(a=>switches.has(a)))throw Error(title+" missing mixed graphics mode");
 const text=y=>String.fromCharCode(...ram.slice(row(y),row(y)+40).map(c=>c&127));
 if(!text(20).startsWith(title)||!text(23).includes('PRESS'))throw Error(title+' boot failed: '+text(20));
 ram[0xc000]=0xda;cpu.stepCycles(90000);
 if(ram[0xc000]||text(23).trim())throw Error(title+' input failed');
 const width=320,height=200,rgba=new Uint8ClampedArray(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const b=ram[row(Math.floor(y/10))+Math.floor(x/8)];
  const c=palette[y%10<5?b&15:b>>4];
  rgba.set([c>>16,(c>>8)&255,c&255,255],4*(y*width+x));
 }
 return {width,height,rgba};
}
