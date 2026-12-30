// PC/AT DOS binaries use a separate, local-only DOSBox filesystem bundle.
export const PCAT_ID='finalty-at';
const omfArchive=name=>/^OMF2097(?: \(\d+\))?\.zip$/i.test(name);
export function pcatArchive(name){return omfArchive(name)||/^(?:FINAT100|BOMBERMAN_DOS_EN)(?: \(\d+\))?\.(?:lzh|lha|zip)$/i.test(name)}
export function pcatCommand(name){return omfArchive(name)?'OMF.EXE':/^BOMBERMAN_DOS_EN(?: \(\d+\))?\.zip$/i.test(name)?'DYNA.EXE':pcatArchive(name)?'FINALTYB.BAT':null}
export function pcatPaths(entries,name){
 if(pcatCommand(name)!=='DYNA.EXE')return null;
 return entries.map(e=>{
  const path=e.name.replace(/\\/g,'/');
  const prefix='bomberman/dynablaster/';
  if(!path.toLowerCase().startsWith(prefix))throw Error('Dyna Blasterの書庫構成が異なります');
  return path.slice(prefix.length);
 });
}
// Keep the two cards on separate I/O, IRQ and DMA resources.
const soundSections={
 sblaster:{sbtype:'sb16',sbbase:'220',irq:'7',dma:'1',hdma:'5'},
 gus:{gus:'true',gusbase:'240',gusirq:'5',gusdma:'3'}
};
// Replace only the managed audio options; retain CPU, startup command and other settings.
export function pcatSoundConfig(conf){
 const lines=conf.replace(/\r\n/g,'\n').split('\n');
 for(const [section,options] of Object.entries(soundSections)){
  const header=lines.findIndex(line=>line.trim().toLowerCase()==='['+section+']');
  if(header<0){
   const auto=lines.findIndex(line=>line.trim().toLowerCase()==='[autoexec]');
   lines.splice(auto<0?lines.length:auto,0,'['+section+']',...Object.entries(options).map(([k,v])=>k+'='+v));
   continue;
  }
  let end=lines.findIndex((line,i)=>i>header&&/^\s*\[.*\]\s*$/.test(line));
  if(end<0)end=lines.length;
  const kept=lines.slice(header+1,end).filter(line=>!Object.hasOwn(options,line.split('=')[0].trim().toLowerCase()));
  lines.splice(header+1,end-header-1,...Object.entries(options).map(([k,v])=>k+'='+v),...kept);
 }
 return lines.join('\n');
}
// Upgrade legacy local bundles in memory at launch, never overwrite stored saves.
export async function withPcatSound(bytes){
 const {unzipSync,zipSync,strFromU8,strToU8}=await import('./deps/fflate.js');
 const path='.jsdos/dosbox.conf';
 const config=unzipSync(bytes,{filter:f=>f.name===path})[path];
 if(!config)throw Error('PC/ATの設定ファイルがありません');
 const before=strFromU8(config),after=pcatSoundConfig(before);
 if(before===after)return bytes;
 const entries=unzipSync(bytes);
 entries[path]=strToU8(after);
 return zipSync(entries,{level:0});
}
export function pcatConfig(command){
 if(!/^[A-Z0-9_-]{1,8}\.(EXE|COM|BAT)$/.test(command))throw Error('PC/ATの起動ファイル名が不正です');
 return pcatSoundConfig('[dosbox]\nmachine=svga_s3\nmemsize=16\n[cpu]\ncore=normal\ncycles=fixed 25000\n[joystick]\njoysticktype=none\n[midi]\nmpu401=none\nmididevice=none\n[ipx]\nipx=false\n[autoexec]\nmount c .\nc:\n'+command+'\n');
}
export async function makePcatBundle(files,command){
 const {zipSync,strToU8}=await import('./deps/fflate.js');const entries=Object.create(null);
 for(const {name,data} of files){
  const key=name.toUpperCase();if(!key.split('/').every(part=>/^[A-Z0-9_!#$%&'()@^\x60{}~-]{1,8}(\.[A-Z0-9_!#$%&'()@^\x60{}~-]{1,3})?$/.test(part))||entries[key])throw Error('PC/ATのファイル名が不正です: '+name);
  entries[key]=data;
 }
 if(!entries[command])throw Error('PC/ATの起動ファイルがありません');
 entries['.jsdos/dosbox.conf']=strToU8(pcatConfig(command));entries['.jsdos/jsdos.json']=strToU8(JSON.stringify({version:'8'}));
 return zipSync(entries,{level:0});
}
const special={Escape:256,Enter:257,Tab:258,Backspace:259,Insert:260,Delete:261,ArrowRight:262,ArrowLeft:263,ArrowDown:264,ArrowUp:265,PageUp:266,PageDown:267,Home:268,End:269,Pause:284,Space:32,ShiftLeft:340,ShiftRight:344,ControlLeft:341,ControlRight:345,AltLeft:342,AltRight:346,Minus:45,Equal:61,BracketLeft:91,BracketRight:93,Backslash:92,Semicolon:59,Quote:39,Backquote:96,Comma:44,Period:46,Slash:47,NumpadDecimal:330,NumpadDivide:331,NumpadMultiply:332,NumpadSubtract:333,NumpadAdd:334,NumpadEnter:335};
export function pcatKey(code){
 if(/^Key[A-Z]$/.test(code))return code.charCodeAt(3);
 if(/^Digit[0-9]$/.test(code))return code.charCodeAt(5);
 if(/^Numpad[0-9]$/.test(code))return 320+Number(code.slice(6));
 if(/^F(?:[1-9]|1[0-2])$/.test(code))return 289+Number(code.slice(1));
 return special[code]??null;
}
const shifted='!@#$%^&*()_+{}|:"<>?~',plain='1234567890-=[]\\;\',./`';
export function pcatChar(c){
 if(typeof c!=='string'||c.length!==1||!/[\x20-\x7e]/.test(c))return null;
 const i=shifted.indexOf(c);
 return i>=0?{key:plain.charCodeAt(i),shift:true}:{key:c.toUpperCase().charCodeAt(0),shift:/[A-Z]/.test(c)};
}

// Existing manual imports can have random IDs and DOS4GW as their first command.
export function isOmfGame(item){
 if(item?.engine!=='pcat')return false;
 return String(item.command||'').toUpperCase()==='OMF.EXE'||
  [item.id,item.title,item.originalName].some(v=>/^omf2097(?: \(\d+\))?(?:\.zip)?(?:\s*[（(]PC\/AT[）)])?$/i.test(String(v||'')));
}
// Default OMF right-keyboard profile, using native DOS keypad scancodes.
export const omfKeys={
 ArrowUp:['Numpad8','▲','ジャンプ'],
 ArrowLeft:['Numpad4','◀','左移動'],
 ArrowDown:['Numpad2','▼','しゃがむ'],
 ArrowRight:['Numpad6','▶','右移動'],
 Escape:['Escape','ESC','メニュー'],
 Enter:['Enter','ENTER','決定'],
 KeyZ:['Enter','ENTER','パンチ'],
 KeyX:['ShiftRight','R SHIFT','キック'],
 Space:['KeyP','P','一時停止']
};

// Eight digital joystick positions, from right clockwise. Return to neutral
// before changing keys; the lower release threshold avoids center chatter.
export function arcadeStick(dx,dy,radius,previous=null){
 if(!Number.isFinite(dx)||!Number.isFinite(dy)||!(radius>0))return {key:null,x:0,y:0};
 const distance=Math.hypot(dx,dy),threshold=radius*(previous?.startsWith('Numpad') ? .14 : .23);
 if(distance<threshold)return {key:null,x:0,y:0};
 const keys=['Numpad6','Numpad3','Numpad2','Numpad1','Numpad4','Numpad7','Numpad8','Numpad9'];
 const sector=(Math.round(Math.atan2(dy,dx)/(Math.PI/4))+8)%8;
 const travel=Math.min(distance,radius*.47)/distance;
 return {key:keys[sector],x:dx*travel,y:dy*travel};
}


// The same eight lever sectors drive either the original OMF keypad
// or two simultaneous arrows on diagonals for general action games.
const actionArrows={
 Numpad6:['ArrowRight'],Numpad3:['ArrowRight','ArrowDown'],
 Numpad2:['ArrowDown'],Numpad1:['ArrowLeft','ArrowDown'],
 Numpad4:['ArrowLeft'],Numpad7:['ArrowLeft','ArrowUp'],
 Numpad8:['ArrowUp'],Numpad9:['ArrowRight','ArrowUp']
};
export function arcadeDirectionKeys(mode,sector){
 if(!Object.hasOwn(actionArrows,sector))return [];
 return mode==='game2'?[sector]:mode==='arcade'?[...actionArrows[sector]]:[];
}
export function arcadeKeyChanges(previous,next){
 return {release:previous.filter(k=>!next.includes(k)),press:next.filter(k=>!previous.includes(k))};
}
