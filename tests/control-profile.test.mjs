import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultProfile,normalizeProfile,mouseDelta,MouseButtons} from '../site/control-profile.js';
test('default profiles distinguish known utilities and games',()=>{
 assert.deepEqual([defaultProfile('basic').orientation,defaultProfile('basic').controls],['portrait','keyboard']);
 assert.equal(defaultProfile('fd',true).controls,'keyboard');
 assert.deepEqual([defaultProfile('superdepth').orientation,defaultProfile('superdepth').controls],['landscape','game']);
});
test('orientation and controls are independent; invalid settings sanitized',()=>{
 const d=defaultProfile('basic');
 const p=normalizeProfile({orientation:'landscape',controls:'keyboard',screenMouse:true,mouseSpeed:12,tapClick:false},d);
 assert.deepEqual(p,{orientation:'landscape',controls:'keyboard',screenMouse:true,mouseSpeed:3,tapClick:false});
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
