// MSX1 primary slots, 8255 keyboard and TMS9918-compatible video.
import {Z80,PSG} from './core.js?v=0.1.87';
const palette=[0,0,0x21c842,0x5edc78,0x5455ed,0x7d76fc,0xd4524d,0x42ebf5,
 0xfc5554,0xff7978,0xd4c154,0xe6ce80,0x21b03b,0xc95bba,0xcccccc,0xffffff];
const colors=palette.map(c=>0xff000000|(c&255)<<16|(c&0xff00)|(c>>16));
class VDP {
 constructor(){
  this.v=new Uint8Array(16384);this.r=new Uint8Array(8);
  this.buf32=new Uint32Array(256*192);
  this.addr=this.buffer=0;this.status=31;this.low=null;
 }
 advance(){this.addr=(this.addr+1)&16383}
 read(port){
  this.low=null;
  if(port===0x99){const value=this.status;this.status=31;return value}
  const value=this.buffer;this.buffer=this.v[this.addr];this.advance();return value;
 }
 write(port,value){
  if(port===0x98){
   this.low=null;this.buffer=this.v[this.addr]=value;this.advance();
  }else if(this.low===null)this.low=value;
  else{
   this.addr=((value&63)<<8)|this.low;
   if(value&128)this.r[value&7]=this.low;
   else if(!(value&64)){this.buffer=this.v[this.addr];this.advance()}
   this.low=null;
  }
 }
 render(){
  const {r,v,buf32:out}=this,bg=r[7]&15;
  out.fill(colors[bg]);
  if(!(r[1]&64))return;
  const text=!!(r[1]&16),multi=r[1]&8,g2=r[0]&2,cols=text?40:32,w=text?6:8;
  const names=(r[2]&15)<<10;
  for(let y=0;y<192;y++){
   let pos=y*256+(text?8:0);
   for(let x=0;x<cols;x++){
    const ch=v[names+(y>>3)*cols+x],offset=((y&192)<<5)+(ch<<3)+(y&7);
    const pattern=g2?((r[4]&4)<<11)|(offset&(((r[4]&3)<<11)|2047)):
     ((r[4]&7)<<11)+(ch<<3)+(multi?(y>>2)&7:y&7);
    const bits=v[pattern],ink=text?r[7]:multi?bits:g2?v[((r[3]&128)<<6)|(offset&(((r[3]&127)<<6)|63))]:v[(r[3]<<6)+(ch>>3)];
    const a=colors[(ink>>4)||bg],b=colors[(ink&15)||bg];
    for(let j=0;j<w;j++)out[pos++]=(multi?j<4:bits&(128>>j))?a:b;
   }
  }
  if(!text)this.sprites();
 }
 sprites(){
  const {v,r,buf32:out}=this,base=(r[5]&127)<<7,patterns=(r[6]&7)<<11;
  const size=r[1]&2?16:8,scale=r[1]&1?2:1,used=new Uint8Array(256);
  for(let y=0;y<192;y++){
   used.fill(0);let count=0;
   for(let i=0;i<32;i++){
    const p=base+i*4,top=v[p];if(top===208)break;
    const dy=Math.floor((y-(top>208?top-256:top)-1)/scale);
    if(dy<0||dy>=size)continue;
    if(++count>4){
     if(!(this.status&64))this.status=(this.status&160)|64|i;
     break;
    }
    const attr=v[p+3],x0=v[p+1]-(attr&128?32:0);
    if(!(attr&15))continue;
    const row=patterns+8*(v[p+2]&(size===16?252:255))+dy;
    for(let dx=0;dx<size*scale;dx++){
     const x=x0+dx,col=Math.floor(dx/scale);
     if(x<0||x>=256||!(v[row+(col>=8?16:0)]&(128>>(col&7))))continue;
     if(used[x])this.status|=32;
     else{out[y*256+x]=colors[attr&15];used[x]=1}
    }
   }
  }
 }
}
export class MSX {
 constructor(bios,logo,cart){
  this.msx=true;this.bios=bios;this.logo=logo;this.cart=cart;
  this.ram=new Uint8Array(65536);this.slots=this.row=0;
  this.keys=new Uint8Array(16).fill(255);
  this.vdp=new VDP();this.psg=new PSG();this.cpu=new Z80(this);this.cpu.reset();
  this.remaining=0;
 }
 slot(a){return (this.slots>>((a>>14)*2))&3}
 read(a){
  switch(this.slot(a)){
   case 0:return a<32768?this.bios[a]:this.logo[a-32768]??255;
   case 1:return this.cart[(a-16384)&(this.cart.length-1)];
   case 3:return this.ram[a];
   default:return 255;
  }
 }
 write(a,value){if(this.slot(a)===3)this.ram[a]=value}
 inPort(port){
  const p=port&255;
  switch(p){
   case 0x98:case 0x99:return this.vdp.read(p);
   case 0xa2:return this.psg.readData();
   case 0xa8:return this.slots;
   case 0xa9:return this.keys[this.row&15];
   case 0xaa:return this.row;
   default:return 255;
  }
 }
 outPort(port,value){
  const p=port&255;
  switch(p){
   case 0x98:case 0x99:this.vdp.write(p,value);break;
   case 0xa0:this.psg.writeAddr(value);break;
   case 0xa1:this.psg.writeData(value);break;
   case 0xa8:this.slots=value;break;
   case 0xaa:this.row=value;break;
   case 0xab:{
    const bit=1<<((value>>1)&7);
    if(!(value&128))this.row=value&1?this.row|bit:this.row&~bit;
    break;
   }
  }
 }
 stepCycles(n){
  this.remaining+=n;
  while(this.remaining>0){
   if((this.vdp.status&128)&&(this.vdp.r[1]&32))this.remaining-=this.cpu.irq(255);
   this.remaining-=this.cpu.step();
  }
 }
 frame(){
  this.vdp.render();this.vdp.status|=128;
  return this.vdp.buf32;
 }
}
