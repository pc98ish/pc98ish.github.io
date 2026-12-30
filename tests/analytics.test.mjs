import test from 'node:test';
import assert from 'node:assert/strict';
import {analyticsContext,publicSoftware,createAnalytics,CONSENT_KEY,counterSiteValid,bindAnalyticsAdmin} from '../site/analytics.js';
import {COUNTER_SITE,ADMIN_ANALYTICS_URL} from '../site/analytics-config.js';
const site='https://pc98ish.github.io/';
const library={kind:'library'},setup={kind:'setup',id:'depth'};
function fixture({counterSite='example-counter',context=library,preference,online=true,dnt,gpc=false,storageBroken=false,fetchFails=false}={}){
 const data=new Map(preference===undefined?[]:[[CONSENT_KEY,preference]]),requests=[];
 const win={navigator:{onLine:online,doNotTrack:dnt,globalPrivacyControl:gpc},localStorage:{getItem:k=>{if(storageBroken)throw Error('blocked');return data.get(k)},setItem:(k,v)=>{if(storageBroken)throw Error('blocked');data.set(k,v)}}};
 const fetcher=(url,opts)=>{requests.push({url:new URL(url),opts});return fetchFails?Promise.reject(Error('blocked')):Promise.resolve({})};
 const a=createAnalytics({win,doc:{},counterSite,context,fetcher});
 const events=()=>requests.map(r=>r.url.searchParams.get('p'));
 return {a,win,requests,events,data};
}
test('context excludes installed apps, private URLs, share imports and other origins',()=>{
 assert.deepEqual(analyticsContext(site),library);
 assert.deepEqual(analyticsContext(site+'launch/depth/?install=1'),setup);
 assert.deepEqual(analyticsContext(site+'launch/depth/play.html'),{kind:'direct',id:'depth'});
 for(const url of [site+'local-launch/private-id/',site+'?shared=private-token',site+'?shareError=1','https://other.example/'])assert.equal(analyticsContext(url),null);
 assert.equal(analyticsContext(site+'launch/depth/play.html',true),null);
 assert.equal(analyticsContext(site,true),null);
});
test('only public catalog software IDs qualify, even for manually imported known titles',()=>{
 const entries=[{id:'depth'}];
 assert.equal(publicSoftware({id:'depth',origin:'default',title:'game'},entries),'depth');
 for(const row of [{id:'depth',origin:'manual'},{id:'private-id',origin:'default'},{id:'../../file',origin:'default'}])assert.equal(publicSoftware(row,entries),null);
 assert.equal(publicSoftware({id:'depth',origin:'default'},null),null);
});
test('empty or invalid counter, explicit opt-out, offline, DNT/GPC or excluded context sends no requests',()=>{
 assert.ok(COUNTER_SITE===''||counterSiteValid(COUNTER_SITE));
 for(const opts of [{counterSite:''},{counterSite:'example.com'},{counterSite:'-wrong'},{preference:'no'},{online:false},{context:null},{dnt:'1'},{gpc:true}]){
  const f=fixture(opts);assert.equal(f.a.record('page_view'),false);assert.equal(f.a.record('software_launch','depth'),false);
  assert.equal(f.requests.length,0);
 }
});
test('default counts one page view and each allowed action without opt-in, cookies, referrer or private data',()=>{
 const f=fixture();assert.equal(f.a.isAllowed(),true);
 assert.equal(f.a.record('page_view'),true);assert.equal(f.a.record('page_view'),false);
 assert.equal(f.a.record('software_launch','depth'),true);assert.equal(f.a.record('software_launch','depth'),true);
 assert.equal(f.a.record('install_request','depth'),true);
 assert.equal(f.a.record('install_success','depth'),false);
 assert.equal(f.a.record('unknown','depth'),false);
 assert.equal(f.a.record('software_launch','private/file'),false);
 assert.deepEqual(f.events(),['/','software_launch/depth','software_launch/depth','install_request/depth']);
 for(const {url,opts} of f.requests){
  assert.equal(url.origin,'https://example-counter.goatcounter.com');
  assert.equal(url.pathname,'/count');assert.equal(url.searchParams.get('ns'),'1');
  assert.equal(opts.credentials,'omit');assert.equal(opts.referrerPolicy,'no-referrer');assert.equal(opts.keepalive,true);
  assert.ok([...url.searchParams.keys()].every(k=>['p','t','e','ns'].includes(k)));
 }
 assert.equal(f.data.size,0);
 f.a.setAllowed(false);assert.equal(f.data.get(CONSENT_KEY),'no');assert.equal(f.a.record('software_launch','depth'),false);assert.equal(f.events().length,4);
});
test('opt-out works in memory even when storage is disabled; rejected fetch does not affect gameplay',async()=>{
 const f=fixture({storageBroken:true,fetchFails:true});
 assert.equal(f.a.record('page_view'),true);
 f.a.setAllowed(false);assert.equal(f.a.record('software_launch','depth'),false);
 await Promise.resolve();
 assert.equal(f.requests.length,1);
});
test('setup success can only count its public manifest ID, no pageview',()=>{
 const f=fixture({context:setup});
 assert.equal(f.a.record('page_view'),false);
 assert.equal(f.a.record('install_success','another'),false);
 assert.equal(f.a.record('install_success','depth'),true);
 assert.equal(f.a.record('software_launch','depth'),false);
 assert.deepEqual(f.events(),['install_success/depth']);
});
test('logo double-click opens authenticated dashboard without altering normal brand href',()=>{
 const handlers={};let opened=0;
 const icon={addEventListener:(name,fn)=>handlers[name]=fn};
 const brand={querySelector:()=>icon,href:site};
 bindAnalyticsAdmin(brand,{win:{location:{assign:()=>assert.fail('double click navigated home')}},open:()=>opened++});
 const click={pointerType:'mouse',detail:1,preventDefault(){}};
 handlers.click(click);handlers.click(click);
 assert.equal(opened,1);assert.equal(brand.href,site);
 assert.ok(new URL(ADMIN_ANALYTICS_URL).hostname.endsWith('.goatcounter.com'));
});
test('touch hold opens dashboard on release and suppresses home navigation; movement cancels',t=>{
 let now=1000; t.mock.method(Date,'now',()=>now);
 const handlers={};let opened=0,prevented=0;
 const icon={addEventListener:(name,fn)=>handlers[name]=fn};
 bindAnalyticsAdmin({querySelector:()=>icon,href:site},{win:{},open:()=>opened++});
 const touch={pointerType:'touch',isPrimary:true,pointerId:1,clientX:4,clientY:5};
 handlers.pointerdown(touch);now+=700;handlers.pointerup(touch);
 handlers.click({...touch,preventDefault:()=>prevented++});
 assert.equal(opened,1);assert.equal(prevented,1);
 now+=1500;handlers.pointerdown(touch);now+=700;handlers.pointermove({...touch,clientX:30});handlers.pointerup(touch);
 assert.equal(opened,1);
});
