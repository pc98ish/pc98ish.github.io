import test from 'node:test';
import assert from 'node:assert/strict';
import {platformFor} from '../site/platform-mark.js';
test('platform badges before and after registration',()=>{
 assert.equal(platformFor('omf2097',null,{path:'approved/OMF2097.ZIP'}),'pcat');
 assert.equal(platformFor('blocks'),'apple2');
 assert.equal(platformFor('sc',null,{path:'approved/SC100.LZH'}),'pc98');
 for(const engine of ['apple2','pcat','pc98'])assert.equal(platformFor('custom',{engine}),engine);
 assert.equal(platformFor('local',{}),'pc98');
});
