// ASCII text-entry keyboard. Characters are translated by the emulator's JIS key map.
export function preferTextMode(id,utility=false){return utility||['basic','freedos','elks'].includes(id)}
// Native IME may commit full-width ASCII. Convert only those characters;
// reject unsupported characters rather than accidentally stopping the guest.
export function nativeText(value){
 const text=String(value).replace(/[！-～]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xfee0)).replace(/　/g,' ');
 return /^[\x20-\x7e]*$/.test(text)&&text.length<=256?text:null;
}
const special=new Set(['Escape','Tab','Backspace','Delete','Insert','Enter','Home','End','PageUp','PageDown','Pause','ArrowUp','ArrowDown','ArrowLeft','ArrowRight',...Array.from({length:10},(_,i)=>'F'+(i+1))]);
export function keyboardTap(message,engine){
 if(typeof message.char==='string'&&message.char.length===1&&/^[\x20-\x7e]$/.test(message.char)){
  const stroke=engine.strokeForChar(message.char);
  if(stroke)return {code:stroke.code,shift:message.ctrl?false:stroke.shift,ctrl:message.ctrl===true};
 }else if(special.has(message.code)){
  const code=engine.DOM_CODE_MAP[message.code];
  if(code!==undefined)return {code,shift:false,ctrl:message.ctrl===true};
 }
 return null;
}
