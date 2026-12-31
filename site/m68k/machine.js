// PC98ish standalone 68000 images. Hardware subset used by the two bundled games.
const pixel=(r,g,b)=>0xff000000|(b<<16)|(g<<8)|r;
export async function machine(item,wasm){
 const amiga=item.engine==='amiga';
 if(!amiga&&item.engine!=='x68000')throw Error('Unknown machine');
 const {instance:{exports:cpu}}=await WebAssembly.instantiate(wasm,{wasi_snapshot_preview1:{random_get:()=>52}});
 const ram=new Uint8Array(cpu.memory.buffer,cpu.boot(),1<<24);
 const bus=new DataView(ram.buffer,ram.byteOffset,ram.length);
 ram.set(item.bytes,0x10000);
 for(let i=2;i<48;i++)bus.setUint32(i*4,0x300+i*2),bus.setUint16(0x300+i*2,0x60fe);
 const width=amiga?320:256,height=256;
 const palette=new Uint32Array(16),planes=new Uint32Array(4);
 function step(pad=0){
  if(amiga){
   ram[0xbfe001]=pad&48?127:255;
   const left=!!(pad&4),right=!!(pad&8);
   bus.setUint16(0xdff00c,(left<<9)|(right<<1)|((left^!!(pad&1))<<8)|(right^!!(pad&2)));
  }else ram[0xe9a001]=~((pad&15)|((pad&48)<<1));
  bus.setUint32(512,0);
  const pc=cpu.step();
  const events=bus.getUint32(512);
  if(!(events&1))throw Error('68000 frame timeout @ '+pc.toString(16));
  const out=new Uint32Array(width*height);
  if(amiga){
   for(let i=0;i<16;i++){
    const c=bus.getUint16(0xdff180+2*i);
    palette[i]=pixel((c>>8&15)*17,(c>>4&15)*17,(c&15)*17);
   }
   for(let p=0;p<4;p++)planes[p]=bus.getUint32(0xdff0e0+p*4);
   for(let i=0;i<out.length;i+=8){
    const j=i>>3,a=ram[planes[0]+j],b=ram[planes[1]+j],c=ram[planes[2]+j],d=ram[planes[3]+j];
    for(let k=0;k<8;k++)out[i+7-k]=palette[(a>>k&1)|(b>>k&1)<<1|(c>>k&1)<<2|(d>>k&1)<<3];
   }
  }else{
   for(let i=0;i<16;i++){
    const c=bus.getUint16(0xe82000+i*2);
    palette[i]=pixel((c>>6&31)*8,(c>>11)*8,(c>>1&31)*8);
   }
   for(let i=0;i<out.length;i++)out[i]=palette[ram[0xc00001+(i>>8)*1024+(i&255)*2]&15];
  }
  return {width,height,rgba:new Uint8ClampedArray(out.buffer),events};
 }
 return {step};
}
