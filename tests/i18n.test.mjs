import test from 'node:test';
import assert from 'node:assert/strict';
import {languages,resolveLanguage,translate,translateMessage} from '../site/i18n.js';
import {messages} from '../site/i18n-messages.js';

test('browser language and explicit preference select one of seven locales',()=>{
 for(const code of Object.keys(languages)){
  assert.equal(resolveLanguage('auto',code+'-XX'),code);
  assert.equal(resolveLanguage(code,'de-DE'),code);
 }
 assert.equal(resolveLanguage('auto','pt-BR'),'pt');
 assert.equal(resolveLanguage('auto','zh-TW'),'zh');
 assert.equal(resolveLanguage('auto','de-DE'),'en');
 assert.equal(resolveLanguage('invalid',undefined),'en');
});
test('all dictionary entries have six complete translations and matching placeholders',()=>{
 for(const [key,translations] of Object.entries(messages)){
  assert.equal(translations.length,6,key);
  const placeholders=s=>[...s.matchAll(/\{\d+\}/g)].map(m=>m[0]).sort();
  for(const value of translations){
   assert.ok(value.trim().length,key);
   assert.deepEqual(placeholders(value),placeholders(key),key);
  }
 }
});
test('labels, dynamic values and raw errors are translated without changing filenames',()=>{
 assert.equal(translate('ja','遊ぶ'),'遊ぶ');
 assert.equal(translate('fr','遊ぶ'),'Jouer');
 assert.equal(translate('en','{0}を遊ぶ','青海'),'Play 青海');
 assert.equal(translate('en','{0} を準備中…','日本語.LZH'),'Preparing 日本語.LZH…');
 assert.equal(translateMessage('en','起動できません: ディスクがありません'),'Cannot start: No disk');
 assert.equal(translateMessage('en','未知のゲストメッセージ'),'未知のゲストメッセージ');
});
