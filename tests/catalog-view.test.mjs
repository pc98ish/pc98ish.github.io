import test from 'node:test';
import assert from 'node:assert/strict';
import {playableCatalog,removeManualRegistration,restoreManualRegistration} from '../site/catalog-view.js';
test('one catalog lists playable titles only, with local data taking precedence',()=>{
 const local=new Map([['superdepth',{id:'superdepth',title:'Super Depth',bytes:'existing save'}],['starchase',{id:'starchase',title:'Star Chase'}],['custom',{id:'custom',title:'My local game'}],['boot',{id:'boot',title:'DOS'}]]);
 const hosted=[{id:'starchase',title:'Star Chase'},{id:'superdepth',title:'Super Depth'},{id:'fd',title:'FD'},{id:'car2',title:'Car II'},{id:'newgame',title:'New game'},{id:'numberdash',title:'Number Dash',type:'builtin',group:'games'},{id:'freedos',title:'FreeDOS(98)',type:'builtin',group:'os'}];
 const result=playableCatalog(local,hosted,{starchase:true,numberdash:true,freedos:true,microef:false,basic:false});
 assert.equal(result.filter(r=>r.id==='superdepth').length,1);
 assert.deepEqual(result.find(r=>r.id==='superdepth'),{id:'superdepth',title:'Super Depth',group:'bio',description:'Bio_100% · DEPTH100.LZH',source:'local',origin:'manual'});
 assert.equal(result.find(r=>r.id==='fd').source,'package');
 assert.equal(result.find(r=>r.id==='fd').group,'utility');
 assert.equal(result.find(r=>r.id==='car2').source,'package');
 assert.equal(result.find(r=>r.id==='custom').group,'games');
 assert.equal(result.find(r=>r.id==='numberdash').source,'bundled');
 assert.equal(result.find(r=>r.id==='newgame').source,'package');
 assert.equal(result.find(r=>r.id==='freedos').group,'os');
 for(const id of ['boot','microef','basic','hello98','kanimiso'])assert.ok(!result.some(r=>r.id===id));
 assert.equal(new Set(result.map(r=>r.id)).size,result.length);
});

test('NX and POY appear first when local files are available, not before',()=>{
 const items=new Map([['poy',{id:'poy',title:'POY'}],['nyahax93',{id:'nyahax93',title:"NyaHaX'93"}],['superdepth',{id:'superdepth',title:'Super Depth'}]]);
 const list=playableCatalog(items,[],{});
 assert.deepEqual(list.map(x=>x.id),['nyahax93','poy','superdepth']);
 assert.equal(playableCatalog(new Map(),[],{}).length,0);
});

test('Ching appears in other games only once playable',()=>{
 const local=new Map([['ching',{id:'ching',title:'青海'}]]);
 assert.equal(playableCatalog(new Map(),[],{}).some(r=>r.id==='ching'),false);
 assert.deepEqual(playableCatalog(local,[],{}).find(r=>r.id==='ching'),{id:'ching',title:'青海',group:'games',description:'PC-98 · 麻雀牌パズル · Zumi · 1992',source:'local',origin:'manual'});
 assert.equal(playableCatalog(new Map(),[{id:'ching',title:'青海'}],{}).find(r=>r.id==='ching').source,'package');
});

test('default origin survives auto installation and offline catalog; manual duplicates remain manual',()=>{
 const items=new Map([['ching',{id:'ching',title:'青海',autoInstalled:true,bytes:'saved drawing'}],['jwc',{id:'jwc',title:'Jw_cad',autoInstalled:false}],['superdepth',{id:'superdepth',title:'Super Depth'}]]);
 const hosted=[{id:'ching',title:'青海'},{id:'jwc',title:'Jw_cad'},{id:'superdepth',title:'Super Depth'},{id:'poy',title:'POY'},{id:'freedos',title:'FreeDOS(98)',type:'builtin',group:'os'}];
 const rows=playableCatalog(items,hosted,{freedos:true});
 const byId=id=>rows.find(r=>r.id===id);
 assert.equal(byId('ching').source,'local');assert.equal(byId('ching').origin,'default');
 assert.equal(byId('jwc').origin,'manual');assert.equal(byId('superdepth').origin,'manual');
 assert.equal(byId('poy').origin,'default');assert.equal(byId('freedos').origin,'default');
 assert.equal(playableCatalog(items,[],{}).some(r=>r.id==='ching'),false);
 assert.equal(playableCatalog(items,null,{}).find(r=>r.id==='ching').origin,'default');
});

test('removing one manual registration exposes the default and protects other saved disks',async()=>{
 const items=new Map([['superdepth',{id:'superdepth',title:'Super Depth',bytes:'saved game'}],['ching',{id:'ching',title:'青海',autoInstalled:true}],['jwc',{id:'jwc',title:'Jw_cad',bytes:'saved drawing'}]]);
 const deleted=[];
 await assert.rejects(removeManualRegistration(items,'superdepth',async()=>{throw Error('storage unavailable')}));
 assert.equal(items.get('superdepth').bytes,'saved game');
 assert.equal(await removeManualRegistration(items,'ching',async id=>deleted.push(id)),false);
 assert.equal(await removeManualRegistration(items,'superdepth',async id=>deleted.push(id)),true);
 assert.deepEqual(deleted,['superdepth']);
 const rows=playableCatalog(items,[{id:'superdepth',title:'Super Depth'}],{});
 assert.equal(rows.find(r=>r.id==='superdepth').origin,'default');assert.equal(items.get('jwc').bytes,'saved drawing');
});


test('removed standard games disappear on existing and new devices without deleting saved data',()=>{
 const items=new Map([['ching',{id:'ching',title:'青海',autoInstalled:true,bytes:'saved score'}],['custom-auto',{id:'custom-auto',title:'Other',autoInstalled:true,bytes:'saved disk'}],['jwc',{id:'jwc',title:'Jw_cad',autoInstalled:false,bytes:'drawing'}]]);
 const old=[{id:'ching',title:'青海'},{id:'custom-auto',title:'Other'}];
 assert.equal(playableCatalog(items,old,{}).filter(r=>r.origin==='default').length,2);
 for(const id of ['ching','custom-auto']){
  assert.equal(playableCatalog(items,[],{}).some(r=>r.id===id),false);
  assert.equal(playableCatalog(new Map(),[],{}).some(r=>r.id===id),false);
 }
 assert.equal(playableCatalog(items,[],{}).find(r=>r.id==='jwc').origin,'manual');
 assert.equal(items.get('ching').bytes,'saved score');
 assert.equal(items.get('custom-auto').bytes,'saved disk');
 assert.equal(playableCatalog(items,old,{}).find(r=>r.id==='ching').source,'local');
});
test('explicit local re-import restores a hidden saved disk without replacing its bytes',async()=>{
 const items=new Map([['ching',{id:'ching',title:'青海',autoInstalled:true,bytes:'saved score'}]]);
 const writes=[];
 await assert.rejects(restoreManualRegistration(items,'ching',[],async()=>{throw Error('denied')}));
 assert.equal(items.get('ching').autoInstalled,true);
 await restoreManualRegistration(items,'ching',[{id:'ching'}],async x=>writes.push(x));
 assert.equal(writes.length,0);
 const restored=await restoreManualRegistration(items,'ching',[],async x=>writes.push(x));
 assert.equal(restored.bytes,'saved score');assert.equal(restored.autoInstalled,false);
 assert.equal(playableCatalog(items,[],{}).find(r=>r.id==='ching').origin,'manual');
 assert.equal(writes.length,1);
});

test('built-in definitions and boot checks never add unregistered titles',()=>{
 const boot={microef:true,starchase:true,numberdash:true,freedos:true,basic:true,elks:true};
 const cachedGames=new Map([['starchase',{id:'starchase',title:'Star Chase',autoInstalled:true,bytes:'saved'}]]);
 const registry=[{id:'freedos',title:'FreeDOS(98)',type:'builtin',group:'os'}];
 assert.deepEqual(playableCatalog(cachedGames,registry,boot).map(x=>x.id),['freedos']);
 assert.deepEqual(playableCatalog(new Map(),[],boot),[]);
 assert.equal(cachedGames.get('starchase').bytes,'saved');
 const restored=playableCatalog(cachedGames,[{id:'starchase',title:'Star Chase',type:'disk',group:'games'}],boot);
 assert.equal(restored[0].source,'local');
});
