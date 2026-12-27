import test from 'node:test';
import assert from 'node:assert/strict';
import {playableCatalog,removeManualRegistration} from '../site/catalog-view.js';
test('one catalog lists playable titles only, with local data taking precedence',()=>{
 const local=new Map([['superdepth',{id:'superdepth',title:'Super Depth',bytes:'existing save'}],['starchase',{id:'starchase',title:'Star Chase'}],['custom',{id:'custom',title:'My local game'}],['boot',{id:'boot',title:'DOS'}]]);
 const hosted=[{id:'starchase',title:'Star Chase'},{id:'superdepth',title:'Super Depth'},{id:'fd',title:'FD'},{id:'car2',title:'Car II'},{id:'newgame',title:'New game'}];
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
 const hosted=[{id:'ching',title:'青海'},{id:'jwc',title:'Jw_cad'},{id:'superdepth',title:'Super Depth'},{id:'poy',title:'POY'}];
 const rows=playableCatalog(items,hosted,{freedos:true});
 const byId=id=>rows.find(r=>r.id===id);
 assert.equal(byId('ching').source,'local');assert.equal(byId('ching').origin,'default');
 assert.equal(byId('jwc').origin,'manual');assert.equal(byId('superdepth').origin,'manual');
 assert.equal(byId('poy').origin,'default');assert.equal(byId('freedos').origin,'default');
 assert.equal(playableCatalog(items,[],{}).find(r=>r.id==='ching').origin,'default');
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
