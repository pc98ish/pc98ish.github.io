// ASCII text-entry keyboard. Characters are translated by the emulator's JIS key map.
const ch=(value,label=value,weight=1)=>({char:value,label,weight});
const key=(code,label=code,weight=1)=>({code,label,weight});
const action=(name,label,weight=1)=>({action:name,label,weight});
const chars=values=>Array.from(values,v=>ch(v));
export function preferTextMode(id,utility=false){return utility||['basic','freedos','elks'].includes(id)}
export function keyboardRows({lower=false,symbols=false,ctrl=false}={}){
 const letters=s=>chars(lower?s.toLowerCase():s);
 return [
  Array.from({length:10},(_,i)=>key('F'+(i+1))),
  chars('1234567890'),
  symbols?chars('!@#$%&\'^~\\'):letters('QWERTYUIOP'),
  [...(symbols?chars('[]<>{}|_?'):letters('ASDFGHJKL')),key('Backspace','BS')],
  symbols?[action('symbols','ABC',1.5),key('Insert','INS'),key('End','HELP'),key('PageUp','ROLL↓'),key('PageDown','ROLL↑'),ch('`'),key('Enter','ENTER',2)]:[action('case',lower?'a→A':'A→a',1.5),...letters('ZXCVBNM'),key('Enter','ENTER',2)],
  chars('":;=+-*/()'),
  [key('Escape','ESC'),key('Tab','TAB'),action('ctrl',ctrl?'CTRL✓':'CTRL'),action('symbols',symbols?'ABC':'記号'),ch(' ','SPACE',2.2),ch(','),ch('.'),key('Delete','DEL')],
  [key('Home','HOME',1.5),key('ArrowLeft','◀'),key('ArrowUp','▲'),key('ArrowDown','▼'),key('ArrowRight','▶'),key('Pause','STOP',1.5)]
 ];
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
