import test from 'node:test';
import assert from 'node:assert/strict';
import {initialZoom,constrainZoom,gestureZoom,guestPoint,chingHideHostCursor} from '../site/screen-zoom.js';
test('pinch scales around midpoint and clamps to the visible guest image',()=>{
 const base=initialZoom();
 assert.deepEqual(gestureZoom(base,{x:0,y:0,distance:100},{x:0,y:0,distance:200},400,250,640,400),{scale:2,x:0,y:0});
 assert.deepEqual(gestureZoom(base,{x:50,y:20,distance:100},{x:50,y:20,distance:200},400,250,640,400),{scale:2,x:-50,y:-20});
 assert.deepEqual(constrainZoom({scale:8,x:999,y:-999},400,250,640,400),{scale:4,x:600,y:-375});
 assert.deepEqual(constrainZoom({scale:0.5,x:99,y:99},400,250,640,400),base);
});
test('one-finger pan after zoom respects aspect ratio and letterboxing',()=>{
 const state={scale:2,x:0,y:0};
 assert.deepEqual(gestureZoom(state,{x:0,y:0,distance:0},{x:999,y:999,distance:0},300,400,640,400),{scale:2,x:150,y:0});
});

test('direct touch coordinates respect letterbox, pinch and pan',()=>{
 const rect={left:10,top:20,width:400,height:400};
 assert.deepEqual(guestPoint({x:210,y:220},rect,initialZoom(),640,400),{x:320,y:200});
 assert.equal(guestPoint({x:210,y:40},rect,initialZoom(),640,400),null);
 assert.deepEqual(guestPoint({x:260,y:245},rect,{scale:2,x:50,y:25},640,400),{x:320,y:200});
 assert.deepEqual(guestPoint({x:385,y:295},rect,{scale:2,x:50,y:25},640,400),{x:420,y:240});
});

import {directButton} from '../site/screen-zoom.js';
test('CAD tap, long press and persistent right button',()=>{assert.equal(directButton(120,false,true,true),1);assert.equal(directButton(450,false,true,true),2);assert.equal(directButton(100,true,true,true),2);assert.equal(directButton(600,false,false,true),0);assert.equal(directButton(600,true,true,false),1)});

test('Ching hides the host only when both cursors are in the visible game image',()=>{
 const rect={left:10,top:20,width:400,height:400},base=initialZoom(),inside={x:210,y:220},guest={x:320,y:200};
 assert.equal(chingHideHostCursor(inside,rect,base,640,400,guest),true);
 assert.equal(chingHideHostCursor({x:210,y:40},rect,base,640,400,guest),false);
 assert.equal(chingHideHostCursor({x:420,y:220},rect,base,640,400,guest),false);
 assert.equal(chingHideHostCursor(inside,rect,base,640,400,null),false);
 assert.equal(chingHideHostCursor(inside,rect,base,640,400,{x:650,y:200}),false);
 assert.equal(chingHideHostCursor(inside,rect,{scale:2,x:0,y:0},640,400,{x:5,y:200}),false);
 assert.equal(chingHideHostCursor(inside,rect,{scale:2,x:0,y:0},640,400,guest),true);
});
