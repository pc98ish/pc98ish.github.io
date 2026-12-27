import test from 'node:test';
import assert from 'node:assert/strict';
import {archiveKind,checkSize,MAX_ARCHIVE,zipPath,downloadName,decodeText,looksBinary,hexDump} from '../site/archive-utils.js';

test('LZH/LHA/ZIP formats and decompression limits',()=>{
 assert.equal(archiveKind('GAME.LZH'),'lzh');assert.equal(archiveKind('game.lha'),'lzh');assert.equal(archiveKind('archive.ZIP'),'zip');
 assert.throws(()=>archiveKind('game.exe'));assert.throws(()=>checkSize(MAX_ARCHIVE,1));assert.throws(()=>checkSize(-1));
});
test('safe download names and ZIP paths preserve Japanese folder names',()=>{
 assert.equal(downloadName('DATA\\説明.TXT'),'説明.TXT');
 assert.equal(zipPath('DATA\\説明.TXT'),'DATA/説明.TXT');
 assert.throws(()=>zipPath('../game.exe'));assert.throws(()=>zipPath('C:\\game.exe'));assert.throws(()=>zipPath('/game.exe'));assert.throws(()=>zipPath('__proto__'));
});
test('Japanese DOS text, UTF-8 and binary previews',()=>{
 const sjis=Uint8Array.of(0x93,0xfa,0x96,0x7b,0x8c,0xea,0x1a);
 assert.equal(decodeText(sjis).text,'日本語');assert.equal(decodeText(sjis).encoding,'shift_jis');
 assert.equal(decodeText(new TextEncoder().encode('日本語')).text,'日本語');
 assert.equal(looksBinary(sjis,'README.TXT'),false);
 assert.equal(looksBinary(Uint8Array.of(77,90,0,1),'GAME.EXE'),true);
 assert.match(hexDump(Uint8Array.of(77,90,0)),/4D 5A 00/);
});
