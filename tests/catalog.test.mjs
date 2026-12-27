import test from 'node:test';
import assert from 'node:assert/strict';
import {recognize,chooseCommand,flatNames,catalog,utilities,allCatalog,isUtility} from '../site/game-catalog.js';
import {validateFiles} from '../site/share-inbox.js';
test('known archive names match exact versions, case and download duplicates',()=>{
 assert.equal(recognize('depth100.LZH'),'superdepth');
 assert.equal(recognize('SC100.LZH'),'sc');
 assert.equal(recognize('STB120.LZH'),'sengokuturb');
 assert.equal(recognize('C2GP100 (1).LZH'),'car2');
 assert.equal(recognize('NX93_110.zip'),'nyahax93');
 assert.equal(recognize('C2GP020.lzh'),'');
 assert.equal(recognize('NX93W101.lzh'),'');
 assert.equal(recognize('depth100.exe'),'');
 assert.equal(new Set(catalog.map(g=>g.id)).size,catalog.length);
});
test('only known executable or sole executable auto-selected',()=>{
 assert.equal(chooseCommand(['SETUP.EXE','DEPTH.EXE'],'superdepth'),'DEPTH.EXE');
 assert.equal(chooseCommand(['TW1.BAT','TWOPN.EXE','TWINS.EXE'],'twins'),'TW1.BAT');
 assert.equal(chooseCommand(['A.EXE','B.EXE'],'superdepth'),null);
 assert.equal(chooseCommand(['GAME.COM'],'unknown'),'GAME.COM');
 assert.equal(chooseCommand(['SETUP.EXE','GGL2.EXE','GOGGLE2.EXE'],'goggle2'),null);
});
test('single archive wrapper is safely removed',()=>{
 assert.deepEqual(flatNames([{name:'GAME/PLAY.EXE'},{name:'GAME/DATA.BIN'}]),['PLAY.EXE','DATA.BIN']);
 assert.throws(()=>flatNames([{name:'../GAME.EXE'}]));
 assert.throws(()=>flatNames([{name:'A/PLAY.EXE'},{name:'B/PLAY.EXE'}]));
 assert.throws(()=>flatNames([{name:'A.EXE'},{name:'a.exe'}]));
});
test('share/import file validation',()=>{
 assert.doesNotThrow(()=>validateFiles([{name:'DEPTH100.LZH',size:100},{name:'game.zip',size:200}]));
 assert.throws(()=>validateFiles([{name:'a.exe',size:1}]));
 assert.throws(()=>validateFiles([{name:'a.lzh',size:65*1024*1024}]));
 assert.throws(()=>validateFiles([]));
});

test('game-first catalog and exact utility recognition',()=>{
 assert.equal(catalog.length,20);
 assert.equal(utilities.length,7);
 assert.equal(new Set(allCatalog.map(g=>g.id)).size,allCatalog.length);
 assert.equal(recognize('fd98_313 (2).lzh'),'fd');
 assert.equal(recognize('fm98t247.lzh'),'filmtn');
 assert.equal(recognize('vx160p.zip'),'vx');
 assert.equal(recognize('DYNAMO12.LZH'),'');
 assert.equal(recognize('MKD101UP.LZH'),'');
 assert.equal(chooseCommand(['SETUP.EXE','FD.COM'],'fd'),'FD.COM');
 assert.equal(isUtility('fd'),true);
 assert.equal(isUtility('car2'),false);
});
