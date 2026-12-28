import test from 'node:test';
import assert from 'node:assert/strict';
import {recognize,chooseCommand,flatNames,catalog,utilities,allCatalog,isUtility} from '../site/game-catalog.js';
import {validateFiles} from '../site/share-inbox.js';
test('known archive names match exact versions, case and download duplicates',()=>{
 assert.equal(recognize('ching25.lzh'),'ching');
 assert.equal(recognize('jwc157a.lzh'),'jwc');
 assert.equal(recognize('CHING25 (1).LZH'),'ching');
 assert.equal(recognize('depth100.LZH'),'superdepth');
 assert.equal(recognize('SC100.LZH'),'sc');
 assert.equal(recognize('STB120.LZH'),'sengokuturb');
 assert.equal(recognize('POY100.LZH'),'poy');
 assert.equal(recognize('NX93_110.LZH'),'nyahax93');
 assert.equal(recognize('FINAT100.LZH'),'finalty-at');
 assert.equal(recognize('TWINS110.LZH'),'twins');
 assert.equal(recognize('TW212.LZH'),'twins2');
 assert.equal(recognize('C2ED100.LZH'),'c2ed');
 assert.equal(recognize('C2GP100 (1).LZH'),'car2');
 assert.equal(recognize('NX93_110.zip'),'nyahax93');
 assert.equal(recognize('C2GP020.lzh'),'');
 assert.equal(recognize('NX93W101.lzh'),'');
 assert.equal(recognize('depth100.exe'),'');
 assert.equal(new Set(catalog.map(g=>g.id)).size,catalog.length);
});
test('only known executable or sole executable auto-selected',()=>{
 assert.equal(chooseCommand(['START.BAT','START200.BAT','T.EXE','ZUMI.COM'],'ching'),'START.BAT');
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
 assert.doesNotThrow(()=>validateFiles(Array.from({length:37},(_,i)=>({name:i+'.lzh',size:100}))));
 assert.throws(()=>validateFiles(Array.from({length:49},(_,i)=>({name:i+'.lzh',size:100}))));
});

test('game-first catalog and exact utility recognition',()=>{
 assert.equal(catalog.length,43);
 assert.equal(utilities.length,11);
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

test('all PC-98 archive names in the supplied collection are recognized for local import',()=>{
 const names='BIOHJA C2ED100 C2GP100 C2RANK CATLET10 CRAY083 CX92_100 CZ102 DADA DEPTH100 DYNAMO16 EFORTH07 F1GP083 FINAL100 FLIXX100 GETS GGL2_100 GS100 KANI123 MARKA1 METYS100 MKD106 MOG003 NX93_110 OZ100 PECKER05 POLA100 POY100 ROLL100 SC100 SEENA2 SSP101 STB120 TW212 TWINS110 YY VIPER083'.split(' ');
 for(const n of names)assert.ok(recognize(n+'.LZH'),n);
 assert.equal(new Set(names.map(n=>recognize(n+'.LZH'))).size,names.length);
});

test('new local titles select the documented startup command',()=>{
 for(const [file,id,commands,expected] of [
 ['tp100.lzh','tochipuyo',['TP.EXE','TP1.EXE','TPV1.EXE'],'TP1.EXE'],
 ['n3_011.lzh','mimiris',['N3.EXE'],'N3.EXE'],
 ['teto.lzh','tetosos',['TETO.BAT','TSSD.COM','ﾃﾄｿｽ.EXE'],'TETO.BAT'],
 ['omf2097.zip','omf2097',['DOS4GW.EXE','OMF.EXE','SETUP.EXE'],'OMF.EXE'],
 ['Bomberman_DOS_EN.zip','dynablaster',['DYNA.EXE'],'DYNA.EXE']
 ]){assert.equal(recognize(file),id);assert.equal(chooseCommand(commands,id),expected)}
});
