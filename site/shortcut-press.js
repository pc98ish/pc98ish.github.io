// A press-and-hold opens the small app action menu; scrolling cancels the press.
export function bindShortcutPress(element,open,{playButton=false}={}){
 let timer=null,press=null,suppressClick=false;
 const show=(point)=>{if(playButton)suppressClick=true;open(element,point)};
 const clear=()=>{clearTimeout(timer);timer=null;press=null};
 element.classList.add('shortcut-target');
 element.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary)return;
  clear();suppressClick=false;press={id:e.pointerId,x:e.clientX,y:e.clientY};
  timer=setTimeout(()=>{const p=press;clear();if(p&&element.isConnected)show(p)},520);
 });
 element.addEventListener('pointermove',e=>{
  if(press?.id===e.pointerId&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>10)clear();
 });
 for(const type of ['pointerup','pointercancel','pointerleave','lostpointercapture'])element.addEventListener(type,clear);
 element.addEventListener('dragstart',e=>e.preventDefault());
 element.addEventListener('contextmenu',e=>{e.preventDefault();clear();show({x:e.clientX,y:e.clientY})});
 // A native Play button retains normal tap, Enter and Space activation.
 if(playButton)element.addEventListener('click',e=>{
  if(!suppressClick||e.detail===0)return;
  suppressClick=false;e.preventDefault();e.stopImmediatePropagation();
 },{capture:true});
 else{element.tabIndex=0;element.setAttribute('role','button')}
 element.setAttribute('aria-haspopup','dialog');
 element.addEventListener('keydown',e=>{if(e.key==='ContextMenu'||(e.shiftKey&&e.key==='F10')||(!playButton&&['Enter',' '].includes(e.key))){e.preventDefault();clear();show()}});
}
