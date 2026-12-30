import test from 'node:test';
import assert from 'node:assert/strict';
import {analyticsContext,publicSoftware,createAnalytics,CONSENT_KEY,measurementIdValid,bindAnalyticsAdmin} from '../site/analytics.js';
import {MEASUREMENT_ID,ADMIN_ANALYTICS_URL} from '../site/analytics-config.js';
const site='https://pc98ish.github.io/';
const library={kind:'library'},setup={kind:'setup',id:'depth'};
function fixture({measurementId='G-TEST12345',context=library,consent=false,online=true}={}){
 const data=new Map(consent?[[CONSENT_KEY,'yes']]:[]),scripts=[];
 const win={navigator:{onLine:online},localStorage:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}};
 const doc={createElement:()=>({}),head:{append:s=>scripts.push(s)}};
 const a=createAnalytics({win,doc,measurementId,context});
 const events=()=>Array.from(win.dataLayer||[],x=>Array.from(x)).filter(x=>x[0]==='event');
 return {a,win,scripts,events,data};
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
test('empty or invalid ID, no consent, offline, or excluded context sends no network requests',()=>{
 assert.ok(MEASUREMENT_ID===''||measurementIdValid(MEASUREMENT_ID));
 for(const opts of [{measurementId:'',consent:true},{measurementId:'bad',consent:true},{consent:false},{consent:true,online:false},{consent:true,context:null}]){
  const f=fixture(opts);assert.equal(f.a.record('page_view'),false);assert.equal(f.a.record('software_launch','depth'),false);
  assert.equal(f.scripts.length,0);assert.deepEqual(f.events(),[]);
 }
});
test('opt in counts one page view and allowed actions using only canonical public data; revoke stops sending',()=>{
 const f=fixture();
 f.a.setConsent(true);assert.equal(f.scripts.length,1);assert.equal(f.scripts[0].referrerPolicy,'no-referrer');
 assert.equal(f.a.record('page_view'),false);assert.equal(f.a.record('software_launch','depth'),true);
 assert.equal(f.a.record('install_request','depth'),true);
 assert.equal(f.a.record('install_success','depth'),false);
 assert.equal(f.a.record('unknown','depth'),false);
 assert.equal(f.a.record('software_launch','private/file'),false);
 assert.deepEqual(f.events().map(e=>e[1]),['page_view','software_launch','install_request']);
 assert.deepEqual(f.events()[1][2],{page_location:site,page_title:'PC98ish',page_referrer:'',software_id:'depth'});
 f.a.setConsent(false);assert.equal(f.win['ga-disable-G-TEST12345'],true);
 assert.equal(f.a.record('software_launch','depth'),false);assert.equal(f.events().length,3);
});
test('setup success can only count its public manifest ID, no pageview',()=>{
 const f=fixture({context:setup,consent:true});
 assert.equal(f.a.record('page_view'),false);
 assert.equal(f.a.record('install_success','another'),false);
 assert.equal(f.a.record('install_success','depth'),true);
 assert.equal(f.a.record('software_launch','depth'),false);
 assert.deepEqual(f.events().map(e=>e[1]),['install_success']);
});
test('logo double-click opens authenticated dashboard without altering normal brand href',()=>{
 const handlers={};let opened=0;
 const icon={addEventListener:(name,fn)=>handlers[name]=fn};
 const brand={querySelector:()=>icon,href:site};
 bindAnalyticsAdmin(brand,{win:{location:{assign:()=>assert.fail('double click navigated home')}},open:()=>opened++});
 const click={pointerType:'mouse',detail:1,preventDefault(){}};
 handlers.click(click);handlers.click(click);
 assert.equal(opened,1);assert.equal(brand.href,site);
 assert.equal(new URL(ADMIN_ANALYTICS_URL).origin,'https://analytics.google.com');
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
