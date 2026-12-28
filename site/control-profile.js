import {preferTextMode} from './text-keyboard.js';
export const SOUND_BOARDS=['86','26k','26k+86'];
export const CONTROL_MODES=['game','keyboard','mouse','screen'];
export function defaultProfile(id,utility=false){
 const keyboard=preferTextMode(id,utility)||['dada','yuutsu'].includes(id);
 const mouse=['sengokuturb','ching','jwc','poy','biohja','crayshoot','c2ed'].includes(id);
 return {orientation:mouse?'landscape':keyboard?'portrait':'landscape',controls:mouse?'mouse':keyboard?'keyboard':'game',screenMouse:mouse,mouseSpeed:1.5,tapClick:true,sound:true,soundPreferenceVersion:1,volume:80,soundBoard:'86',haptic:true};
}
export function normalizeProfile(value,defaults){
 const p=value&&typeof value==='object'?value:{};
 return {
  orientation:p.orientation==='portrait'||p.orientation==='landscape'?p.orientation:defaults.orientation,
  controls:CONTROL_MODES.includes(p.controls)?p.controls:defaults.controls,
  screenMouse:typeof p.screenMouse==='boolean'?p.screenMouse:defaults.screenMouse,
  mouseSpeed:Number.isFinite(p.mouseSpeed)?Math.max(.5,Math.min(3,p.mouseSpeed)):defaults.mouseSpeed,
  tapClick:typeof p.tapClick==='boolean'?p.tapClick:defaults.tapClick,
  // Old profiles were created with sound OFF automatically. Migrate once.
  sound:p.soundPreferenceVersion===1&&typeof p.sound==='boolean'?p.sound:defaults.sound,
  soundPreferenceVersion:1,
  volume:Number.isFinite(p.volume)?Math.max(0,Math.min(100,p.volume)):defaults.volume,
  soundBoard:SOUND_BOARDS.includes(p.soundBoard)?p.soundBoard:defaults.soundBoard,
  haptic:typeof p.haptic==='boolean'?p.haptic:defaults.haptic
 };
}
export function mouseDelta(dx,dy,speed,carry={x:0,y:0}){
 const x=dx*speed+carry.x,y=dy*speed+carry.y;
 const ix=Math.trunc(x)||0,iy=Math.trunc(y)||0;
 return {dx:ix,dy:iy,carry:{x:x-ix,y:y-iy}};
}
// Keep short clicks visible for at least three emulated frames.
export class MouseButtons{
 held=0;until=[0,0];
 set(mask,frame){mask&=3;for(let i=0;i<2;i++){const bit=1<<i;if((mask&bit)&&!(this.held&bit))this.until[i]=Math.max(this.until[i],frame+3)}this.held=mask;return this.output(frame)}
 tap(bit,frame){if(bit===1||bit===2)this.until[bit===1?0:1]=Math.max(this.until[bit===1?0:1],frame+3);return this.output(frame)}
 output(frame){let mask=this.held;for(let i=0;i<2;i++)if(frame<this.until[i])mask|=1<<i;return mask}
 reset(){this.held=0;this.until=[0,0];return 0}
}

// The rotation button offers the opposite of the actual displayed orientation,
 // not the saved preference (a browser can reject orientation locking).
export function displayOrientation(type,portrait){return /^(portrait|landscape)/.test(type||'')?type.split('-')[0]:portrait?'portrait':'landscape'}
export function oppositeOrientation(orientation){return orientation==='portrait'?'landscape':'portrait'}

// CSS fallback rotates the complete player clockwise; transform screen
// coordinates back into the logical player axes for touch, mouse and zoom.
export function layoutPoint(x,y,rotated){return rotated?{x:y,y:-x}:{x,y}}
export function layoutRect(rect,rotated){return rotated?{left:rect.top,top:-(rect.left+rect.width),width:rect.height,height:rect.width}:rect}
export function orientationLayout(actual,selected,width,height){
 const layout=selected||actual,rotated=layout!==actual;
 return {layout,rotated,width:rotated?height:width,height:rotated?width:height};
}
