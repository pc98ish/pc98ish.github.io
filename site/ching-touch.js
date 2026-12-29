// CHING25's original ZUMI.COM (1992-11-20) exposes its cursor position
// via INT 33h. Read the resident driver's state, never write guest memory.
// If the signature or coordinate range differs, leave the relative mouse intact.
function word(bytes,offset,signed=false){
 const n=bytes[offset]|bytes[offset+1]<<8;return signed&&n>=32768?n-65536:n;
}
export function readChingMouse(pc){
 try{
  const vector=pc.readMemory(0x33*4,4);
  if(vector.length!==4||word(vector,0)!==0x187)return null;
  const base=word(vector,2)*16;
  if(base<0x1000||base+0x2042>=0xa0000)return null;
  const sig=pc.readMemory(base+0x191,10);
  if(String.fromCharCode(...sig)!=='Zumi Mouse')return null;
  const state=pc.readMemory(base+0x2009,0x21);
  if(state.length!==0x21)return null;
  const [minX,maxX,minY,maxY,gainX,gainY]=[0,2,4,6,8,10].map(i=>word(state,i,true));
  const rawX=word(state,0x11,true),rawY=word(state,0x13,true);
  // INT 33h function 3 reports the raw coordinates plus the cursor hot spot.
  const offsetX=word(state,0x1d,true),offsetY=word(state,0x1f,true);
  if(minX<0||maxX>639||minY<0||maxY>399||minX>maxX||minY>maxY||rawX<minX||rawX>maxX||rawY<minY||rawY>maxY||gainX<0||gainX>9||gainY<0||gainY>9||Math.abs(offsetX)>32||Math.abs(offsetY)>32)return null;
  return {x:rawX+offsetX,y:rawY+offsetY,minX:minX+offsetX,maxX:maxX+offsetX,minY:minY+offsetY,maxY:maxY+offsetY,gainX:gainX||0.5,gainY:gainY||0.5};
 }catch{return null}
}
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function chingMouseStep(pc,target,{hover=false}={}){
 const state=readChingMouse(pc);
 if(!state||!Number.isInteger(target.x)||!Number.isInteger(target.y)||target.x<0||target.x>=640||target.y<0||target.y>=400)return null;
 const x=clamp(target.x,state.minX,state.maxX),y=clamp(target.y,state.minY,state.maxY);
 // Don't click a different control when the guest restricts the cursor.
 if(!hover&&(Math.abs(x-target.x)>3||Math.abs(y-target.y)>3))return null;
 const ex=x-state.x,ey=y-state.y;
 if(Math.abs(ex)<=Math.max(1,state.gainX/2)&&Math.abs(ey)<=Math.max(1,state.gainY/2))return {arrived:true};
 // The emulated uPD8255A mouse counter is signed 8-bit. Use small pulses and
 // read the actual position again after guest mouse interrupts have run.
 return {arrived:false,dx:clamp(Math.round(ex/state.gainX),-96,96),dy:clamp(Math.round(ey/state.gainY),-96,96)};
}
