// A press-and-hold opens the small app action menu; scrolling cancels the press.
export function bindShortcutPress(element,open){
 let timer=null,press=null;
 const clear=()=>{clearTimeout(timer);timer=null;press=null};
 element.classList.add('shortcut-target');
 element.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary)return;
  clear();press={id:e.pointerId,x:e.clientX,y:e.clientY};
  timer=setTimeout(()=>{const p=press;clear();if(p&&element.isConnected)open(element,p)},520);
 });
 element.addEventListener('pointermove',e=>{
  if(press?.id===e.pointerId&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>10)clear();
 });
 for(const type of ['pointerup','pointercancel','pointerleave','lostpointercapture'])element.addEventListener(type,clear);
 element.addEventListener('dragstart',e=>e.preventDefault());
 element.addEventListener('contextmenu',e=>{e.preventDefault();clear();open(element,{x:e.clientX,y:e.clientY})});
 element.tabIndex=0;element.setAttribute('role','button');element.setAttribute('aria-haspopup','dialog');
 element.addEventListener('keydown',e=>{if(['Enter',' ','ContextMenu'].includes(e.key)||(e.shiftKey&&e.key==='F10')){e.preventDefault();clear();open(element)}});
}
