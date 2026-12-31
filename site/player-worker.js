// All guest execution lives here; terminating this Worker never calls into a frozen guest.
import {startupCommand} from './bundled.js?v=0.1.86';
import {keyboardTap} from './text-keyboard.js?v=0.1.86';
import {MouseButtons,SOUND_BOARDS} from './control-profile.js?v=0.1.86';
import {cursorStep} from './cursor-tap.js?v=0.1.86';
import {chingMouseStep,readChingMouse} from './ching-touch.js?v=0.1.86';
import {thumbnailPixels,canCaptureThumbnail} from './thumbnail.js?v=0.1.86';
const mouse=new MouseButtons();let lastMouse=0,cursorTarget=null;
const directQueue=[];let directActive=null,directAfter=0,hoverTarget=null;
const validMouseTarget=m=>Number.isInteger(m.x)&&m.x>=0&&m.x<640&&Number.isInteger(m.y)&&m.y>=0&&m.y<400;
function cancelDirect(){directQueue.length=0;directActive=null;directAfter=0;hoverTarget=null}
function advanceDirect(){
 if(pc.frames<directAfter)return;
 if(!directActive)directActive=directQueue.shift();
 // Desktop hover is coalesced, never queued behind old mouse positions.
 // Pending clicks take priority and must arrive before pressing the button.
 if(!directActive){
  if(!hoverTarget)return;
  const step=chingMouseStep(pc,hoverTarget,{hover:true});
  if(!step||step.arrived||pc.frames>hoverTarget.deadline||!step.dx&&!step.dy){hoverTarget=null;return}
  pc.mouseMove(step.dx,step.dy);directAfter=pc.frames+3;return;
 }
 const step=chingMouseStep(pc,directActive);
 if(!step||pc.frames>directActive.deadline){directActive=null;send('status',{message:'直接タップできませんでした。タッチパッドで操作できます。'});return}
 if(step.arrived){
  if(directActive.button){applyMouse(mouse.tap(directActive.button,pc.frames));directAfter=pc.frames+7}
  directActive=null;return;
 }
 if(!step.dx&&!step.dy){directActive=null;return}
 pc.mouseMove(step.dx,step.dy);directAfter=pc.frames+3;
}
function advanceCursor(){
 if(!cursorTarget||pc.pendingInput)return;
 if(pc.frames<cursorTarget.after)return;
 const step=cursorStep(pc.screen(),pc.textScreen(),cursorTarget,cursorTarget.expected);
 if(!step||cursorTarget.remaining<=0){cursorTarget=null;return}
 cursorTarget.expected=step.expected;cursorTarget.remaining--;cursorTarget.after=pc.frames+8;
 pc.pressKey(core.DOM_CODE_MAP[step.key]);
}
function applyMouse(mask){if(pc&&mask!==lastMouse){lastMouse=mask;pc.mouseButtons(!!(mask&1),!!(mask&2))}}
let pc,core,current,timer,last=0,debt=0,lastVersion=-1,visible=true,audioEnabled=false,screenReady=true,heartbeat=0;
const held=new Map(),pending=new Map();
const fallback={ArrowUp:0x3a,ArrowLeft:0x3b,ArrowRight:0x3c,ArrowDown:0x3d,Space:0x34,Enter:0x1c,Escape:0x00,KeyZ:0x29,KeyX:0x2a,KeyC:0x2b};
const send=(type,extra={})=>postMessage({type,...extra});
function scan(k){const mapped=current?.keys?.[k]??k;return core?.DOM_CODE_MAP[mapped]??fallback[mapped]}
function releaseAll(){cancelDirect();cursorTarget=null;held.clear();pending.clear();pc?.releaseAllKeys();applyMouse(mouse.reset())}
function key(k,on){const code=scan(k);if(!pc||code===undefined)return;
 if(on){if(held.has(k))return;pending.delete(k);held.set(k,pc.frames);pc.keyDown(code)}
 else if(held.has(k)){const f=held.get(k);held.delete(k);if(pc.frames-f<3)pending.set(k,f+3);else pc.keyUp(code)}
}
function fail(e){clearTimeout(timer);send('error',{message:e?.message||String(e)})}
function tick(){
 try{
  if(!visible){last=0;debt=0;timer=setTimeout(tick,40);return}
  if(!pc?.isPowered){send('status',{message:'ゲストが停止しました。再起動または一覧へ戻れます。'});return}
  const now=performance.now();if(now-heartbeat>2000){heartbeat=now;send('heartbeat')}if(!last)last=now;debt+=Math.min(70,now-last);last=now;
  const n=Math.min(4,Math.floor(debt/17.7));
  if(n>0){debt-=n*17.7;
   for(const [k,f] of pending){if(pc.frames>=f&&!held.has(k)){pc.keyUp(scan(k));pending.delete(k)}}
   applyMouse(mouse.output(pc.frames));pc.runFrames(n);applyMouse(mouse.output(pc.frames));advanceCursor();advanceDirect();
   if(screenReady&&pc.screenVersion!==lastVersion){const s=pc.screen(),rgba=s.rgba;lastVersion=s.version;screenReady=false;postMessage({type:'screen',width:s.width,height:s.height,rgba,...(current?.id==='ching'?{chingCursor:readChingMouse(pc)}:{})},[rgba.buffer])}
   const samples=pc.drainAudio();if(audioEnabled&&samples.length){postMessage({type:'audio',samples,sampleRate:pc.sampleRate},[samples.buffer])}
   if(current?.startup&&!current.startupDone&&pc.frames%30<n&&pc.frames>=(current.startupAfter||0)){
    const command=startupCommand(current.startup,current.startupStage||0,pc.textScreen());
    if(command){current.startupStage=(current.startupStage||0)+1;current.startupAfter=pc.frames+command.length*12+180;pc.typeText(command);
     if(current.startup==='basic'&&current.startupStage===2||current.startup==='microef'&&current.startupStage===4){current.startupDone=true;send('status',{message: current.startup==='microef'?'方向キーで移動・Zで攻撃・Xで終了。ENTERで開始。':'BASIC起動。文字入力を使えます。'})}}
   }
   if(current?.archive&&!current.commandSent&&pc.frames%30<n&&/[A-Z]:\\>/i.test(pc.textScreen())){current.commandSent=true;current.commandFrame=pc.frames;send('status',{message:'DOS起動済み。ソフト開始: '+current.command});pc.typeText('B:\n'+current.command+'\n')}
   if(current?.wantThumb&&!current.thumbnailDone&&pc.frames-(current.thumbSample||0)>=120){
    current.thumbSample=pc.frames;
    if(canCaptureThumbnail({frames:pc.frames,archive:current.archive,commandFrame:current.commandFrame,text:current.archive?pc.textScreen():'',previousSample:pc.frames-120})){
     const rgba=thumbnailPixels(pc.screen());if(rgba){current.thumbnailDone=true;postMessage({type:'thumbnail',rgba},[rgba.buffer])}
    }
   }
  }
  timer=setTimeout(tick,8);
 }catch(e){fail(e)}
}
self.onmessage=async({data:m})=>{try{
 if(m.type==='init'){
  cancelDirect();cursorTarget=null;current={...m.item,commandSent:false};core=await import('./engine/dist/index.js');
  pc=await core.PC98.create({config:{cpu:'i286',clockMultiple:4,soundBoard:SOUND_BOARDS.includes(m.soundBoard)?m.soundBoard:'86'}});
  audioEnabled=m.audioEnabled===true;
  if(current.archive){pc.insertDisk('fdd',0,m.boot.filename,m.boot.bytes);pc.insertDisk('fdd',1,current.filename,current.bytes)}
  else {pc.insertDisk(current.kind,0,current.filename,current.bytes);if(current.dataDisk)pc.insertDisk('fdd',1,current.id==='freedos'?'work-data.hdm':'microef.hdm',current.dataDisk)}
  pc.reset();send('ready');tick();
 }else if(m.type==='saveDisk'||m.type==='folderSnapshot'){
  try{
   if(!pc||!current?.filename)throw Error('ディスクがありません');
   const data=m.type==='folderSnapshot'&&current.id==='freedos';
   const bytes=pc.readDisk(data?'work-data.hdm':current.filename);
   if(bytes.length!==(data?current.dataDisk.length:current.bytes.length))throw Error('ディスクのサイズが変わりました');
   postMessage({type:m.type==='folderSnapshot'?'folder-snapshot':'disk-saved',bytes},[bytes.buffer]);
  }catch(e){send(m.type==='folderSnapshot'?'folder-snapshot-error':'disk-save-error',{message:e.message})}
  }else if(m.type==='chingTouch'){
  if(pc&&['ching','jwc'].includes(current?.id)&&validMouseTarget(m)&&directQueue.length<8){
   hoverTarget=m.desktop&&current.id==='ching'?{x:m.x,y:m.y,deadline:pc.frames+120}:null;
   directQueue.push({x:m.x,y:m.y,button:[1,2].includes(m.button)?m.button:0,deadline:pc.frames+120});
  }
 }else if(m.type==='chingHover'){
  if(pc&&current?.id==='ching')hoverTarget=validMouseTarget(m)?{x:m.x,y:m.y,deadline:pc.frames+120}:null;
 }else if(m.type==='mouseMove'){
  cancelDirect();if(pc&&Number.isFinite(m.dx)&&Number.isFinite(m.dy))pc.mouseMove(Math.max(-4096,Math.min(4096,Math.trunc(m.dx))),Math.max(-4096,Math.min(4096,Math.trunc(m.dy))));
 }else if(m.type==='mouseButtons'){
  cancelDirect();if(pc)applyMouse(mouse.set(Number(m.buttons)||0,pc.frames));
 }else if(m.type==='mouseTap'){
  cancelDirect();if(pc)applyMouse(mouse.tap(m.button,pc.frames));
 }else if(m.type==='cursorTap'){
  if(pc&&['basic','freedos','elks'].includes(current?.id)&&Number.isInteger(m.row)&&m.row>=0&&m.row<25&&Number.isInteger(m.col)&&m.col>=0&&m.col<80){
   cursorTarget={row:m.row,col:m.col,expected:null,remaining:80,after:pc.frames};
  }
 }else if(m.type==='tap'){
  cursorTarget=null;
  if(!pc||!core)return;
  const stroke=keyboardTap(m,core);if(stroke)pc.pressKey(stroke.code,{shift:stroke.shift,ctrl:stroke.ctrl});
 }else if(m.type==='key'){cursorTarget=null;key(m.key,m.on)}
 else if(m.type==='release')releaseAll();
 else if(m.type==='text'){cursorTarget=null;pc?.typeText(m.text)}
 else if(m.type==='screenAck')screenReady=true;
 else if(m.type==='visible'){visible=m.visible;if(!visible)releaseAll()}
 else if(m.type==='audio')audioEnabled=m.enabled;
}catch(e){fail(e)}};

