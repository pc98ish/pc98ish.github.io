import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultProfile,catalogDefaultProfile,storedProfile,serializeProfile,normalizeProfile,mouseDelta,MouseButtons,displayOrientation,oppositeOrientation,layoutPoint,layoutRect,orientationLayout,playerViewport} from '../site/control-profile.js';
test('default profiles distinguish known utilities and games',()=>{
 assert.deepEqual([defaultProfile('basic').orientation,defaultProfile('basic').controls],['portrait','keyboard']);
 assert.equal(defaultProfile('fd',true).controls,'keyboard');
 assert.equal(defaultProfile('sengokuturb').controls,'mouse');
 assert.equal(defaultProfile('sengokuturb').screenMouse,true);
 assert.equal(defaultProfile('ching').controls,'mouse');
 assert.equal(defaultProfile('jwc',true).controls,'mouse');
 assert.equal(defaultProfile('ching').screenMouse,true);
 assert.equal(defaultProfile('poy').controls,'mouse');
 assert.equal(defaultProfile('poy').orientation,'landscape');
 assert.deepEqual([defaultProfile('superdepth').orientation,defaultProfile('superdepth').controls],['landscape','game']);
});
test('orientation and controls are independent; invalid settings sanitized',()=>{
 const d=defaultProfile('basic');
 const p=normalizeProfile({orientation:'landscape',controls:'keyboard',screenMouse:true,mouseSpeed:12,tapClick:false},d);
 assert.deepEqual(p,{orientation:'landscape',controls:'keyboard',screenMouse:true,mouseSpeed:3,tapClick:false,sound:true,soundPreferenceVersion:1,volume:80,soundBoard:'86',haptic:true});
 assert.deepEqual(normalizeProfile({controls:'bogus',orientation:'bogus',mouseSpeed:NaN},d),d);
 assert.equal(normalizeProfile({controls:'mouse',orientation:'portrait'},d).controls,'mouse');
});
test('fractional motion accumulates and preserves direction',()=>{
 const a=mouseDelta(1,-1,.5);assert.equal(a.dx,0);assert.equal(a.dy,0);
 const b=mouseDelta(1,-1,.5,a.carry);assert.equal(b.dx,1);assert.equal(b.dy,-1);
});
test('quick left and right clicks last at least three guest frames and release on cancellation',()=>{
 const m=new MouseButtons();
 assert.equal(m.set(1,10),1);assert.equal(m.set(0,10),1);
 assert.equal(m.output(12),1);assert.equal(m.output(13),0);
 assert.equal(m.tap(2,14),2);assert.equal(m.output(16),2);assert.equal(m.output(17),0);
 assert.equal(m.set(3,18),3);assert.equal(m.reset(),0);assert.equal(m.output(19),0);
});

test('sound is on by default, preferences clamp volume and select supported board',()=>{
 const d=defaultProfile('starchase');
 assert.equal(d.sound,true);
 assert.equal(d.haptic,true);
 const p=normalizeProfile({sound:false,soundPreferenceVersion:1,volume:140,soundBoard:'26k',haptic:false},d);
 assert.equal(p.sound,false);assert.equal(p.volume,100);assert.equal(p.soundBoard,'26k');assert.equal(p.haptic,false);
 assert.equal(normalizeProfile({soundBoard:'bogus'},d).soundBoard,'86');
});

test('migrate the old default-muted profiles once, without changing other settings',()=>{
 const d=defaultProfile('starchase');
 const legacy=normalizeProfile({sound:false,orientation:'portrait',controls:'mouse',volume:65},d);
 assert.equal(legacy.sound,true);assert.equal(legacy.soundPreferenceVersion,1);
 assert.equal(legacy.orientation,'portrait');assert.equal(legacy.controls,'mouse');assert.equal(legacy.volume,65);
 assert.equal(normalizeProfile({...legacy,sound:false},d).sound,false);
});

test('rotation button uses the real display orientation, not the requested preference',()=>{
 assert.equal(oppositeOrientation(displayOrientation(null,true)),'landscape');
 assert.equal(oppositeOrientation(displayOrientation(null,false)),'portrait');
 assert.equal(displayOrientation('landscape-secondary',true),'landscape');
 assert.equal(displayOrientation('portrait-primary',false),'portrait');
});

test('manual orientation stays selected when physical rotation is unavailable',()=>{
 assert.deepEqual(orientationLayout('portrait','landscape',390,820),{layout:'landscape',rotated:true,width:820,height:390});
 assert.deepEqual(orientationLayout('landscape','landscape',820,390),{layout:'landscape',rotated:false,width:820,height:390});
 assert.deepEqual(orientationLayout('landscape','portrait',820,390),{layout:'portrait',rotated:true,width:390,height:820});
 assert.deepEqual(orientationLayout('portrait',null,390,820),{layout:'portrait',rotated:false,width:390,height:820});
});
test('clockwise fallback maps screen touches and relative mouse movement to logical coordinates',()=>{
 const r={left:100,top:20,width:80,height:120};
 const logical=layoutRect(r,true);
 assert.deepEqual(logical,{left:20,top:-180,width:120,height:80});
 assert.deepEqual(layoutPoint(180,20,true),{x:20,y:-180});
 assert.deepEqual(layoutPoint(100,140,true),{x:140,y:-100});
 const a=layoutPoint(150,60,true),b=layoutPoint(140,80,true);
 assert.deepEqual({dx:b.x-a.x,dy:b.y-a.y},{dx:20,dy:10});
});

test('vibration preference is independent, persists across game launches, and defaults to ON',()=>{
 const d=defaultProfile('ching');
 assert.equal(d.haptic,true);
 const stored=JSON.parse(JSON.stringify({...d,haptic:false}));
 assert.equal(normalizeProfile(stored,d).haptic,false);
 assert.equal(normalizeProfile({...stored,haptic:'false'},d).haptic,true);
 assert.equal(defaultProfile('poy').haptic,true);
});

test('visible viewport clamps browser fullscreen oversize and fits rotated layouts',()=>{
 const base={innerWidth:960,innerHeight:450,clientWidth:960,clientHeight:450};
 assert.deepEqual(playerViewport({...base,visualWidth:960,visualHeight:412}),{left:0,top:0,width:960,height:412});
 assert.deepEqual(playerViewport({...base,visualWidth:960,visualHeight:450,fullscreen:true,screenWidth:960,screenHeight:412}),{left:0,top:0,width:960,height:412});
 assert.equal(playerViewport({...base,fullscreen:true,screenWidth:412,screenHeight:960}).height,450);
 assert.equal(playerViewport({...base,visualWidth:480,visualHeight:225,scale:2}).height,450);
 const box=playerViewport({innerWidth:412,innerHeight:900,clientWidth:412,clientHeight:900,visualWidth:412,visualHeight:840,offsetTop:5});
 assert.deepEqual(box,{left:0,top:5,width:412,height:840});
 assert.deepEqual(orientationLayout('portrait','landscape',box.width,box.height),{layout:'landscape',rotated:true,width:840,height:412});
});

test('registry defaults control orientation and mouse settings without a title-specific list',()=>{
 const d=catalogDefaultProfile('flixx',false,{controls:'mouse',orientation:'landscape'});
 assert.equal(d.controls,'mouse');assert.equal(d.screenMouse,true);assert.equal(d.orientation,'landscape');
 const k=catalogDefaultProfile('newgame',false,{controls:'keyboard'});
 assert.equal(k.controls,'keyboard');assert.equal(k.orientation,'portrait');
 assert.deepEqual(catalogDefaultProfile('poy'),defaultProfile('poy'));
});
test('legacy saved automatic defaults migrate to new standard without dropping actual choices',()=>{
 const old=defaultProfile('flixx');
 const next=catalogDefaultProfile('flixx',false,{controls:'mouse',orientation:'landscape'});
 assert.deepEqual(storedProfile(old,old,next),next);
 const saved=storedProfile({...old,volume:45,orientation:'portrait',sound:false},old,next);
 assert.equal(saved.controls,'mouse');assert.equal(saved.volume,45);assert.equal(saved.orientation,'portrait');assert.equal(saved.sound,false);
 const custom=storedProfile({...old,controls:'keyboard'},old,next);assert.equal(custom.controls,'keyboard');
 const encoded=serializeProfile({...next,controls:'game',orientation:'portrait'},next);
 assert.deepEqual(encoded,{profileVersion:2,overrides:{orientation:'portrait',controls:'game'}});
 assert.deepEqual(storedProfile(JSON.parse(JSON.stringify(encoded)),old,next),{...next,controls:'game',orientation:'portrait'});
 assert.deepEqual(storedProfile(serializeProfile(next,next),old,next),next);
});

test('GAME2 is a separate persistent mode and does not reinterpret legacy OMF profiles',async()=>{
 const {CONTROL_MODES,isGameControl,usesArcadeStick}=await import('../site/control-profile.js');
 assert.deepEqual(CONTROL_MODES,['game','arcade','game2','keyboard','mouse','screen']);
 assert.equal(defaultProfile('omf2097').controls,'game2');
 const d=defaultProfile('finalty-at');
 const saved=serializeProfile({...d,controls:'arcade'},d);
 assert.deepEqual(saved.overrides,{controls:'arcade'});
 assert.equal(storedProfile(saved,d,d).controls,'arcade');
 assert.equal(storedProfile({profileVersion:2,overrides:{controls:'game2'}},d,d).controls,'game2');
 assert.equal(catalogDefaultProfile('test',false,{controls:'arcade'}).controls,'arcade');
 assert.equal(isGameControl('arcade'),true);assert.equal(usesArcadeStick('arcade'),true);
 assert.equal(usesArcadeStick('game2'),true);assert.equal(usesArcadeStick('game'),false);
});
