const {chromium}=require('playwright'), {readFileSync}=require('fs'), assert=require('assert/strict');
const esbuild=require('node:module').createRequire(require.resolve('tsx'))('esbuild');
if(!process.env.GA4_TAG_FIXTURE) throw new Error('Set GA4_TAG_FIXTURE to a locally downloaded Google tag JavaScript file. All network requests are intercepted.');
const code=esbuild.transformSync(readFileSync('lib/ga4.ts','utf8'),{loader:'ts',format:'iife',globalName:'GR'}).code;
const html=readFileSync('public/ga4-frame.html','utf8'), frame=readFileSync('public/ga4-frame.js','utf8'), tag=readFileSync(process.env.GA4_TAG_FIXTURE);
(async()=>{
const browser=await chromium.launch({...(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {}),headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
const context=await browser.newContext(), log=[];
await context.route('**/*', async r=>{
const q=r.request(),u=new URL(q.url());
if(u.hostname==='gitreverse.com'){
if(u.pathname==='/harness.js') return r.fulfill({body:code,contentType:'application/javascript'});
if(u.pathname==='/ga4-frame.html')return r.fulfill({body:html,contentType:'text/html',headers:{'referrer-policy':'no-referrer','content-security-policy':"default-src 'none'; script-src 'self' https://www.googletagmanager.com; connect-src https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com; img-src https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com; frame-ancestors 'self'; base-uri 'none'; form-action 'none'"}});
if(u.pathname==='/ga4-frame.js')return r.fulfill({body:frame,contentType:'application/javascript'});
return r.fulfill({contentType:'text/html',body:'<html><head><title>PRIVATE_TITLE</title></head><body><script src="/harness.js"></script></body></html>'});
}
log.push({url:q.url(),body:q.postData(),referer:q.headers().referer||''});
if(u.hostname==='www.googletagmanager.com' && u.pathname==='/gtag/js')return r.fulfill({body:tag,contentType:'application/javascript'});
return r.fulfill({status:204,headers:{'access-control-allow-origin':'*'}});
});
const p=await context.newPage();p.on('pageerror',e=>console.log('ERROR',e.message));p.on('console',m=>{if(m.type()==='error')console.log('ERROR',m.text().slice(0,200))});
const events=()=>log.filter(l=>l.url.includes('/collect')).flatMap(l=>{
const common=Object.fromEntries(new URL(l.url).searchParams);const lines=(l.body||'').split('\n').filter(Boolean);
return lines.length?lines.map(line=>({...common,...Object.fromEntries(new URLSearchParams(line))})):[common]
});
const wait=async (f,name)=>{for(let i=0;i<160;i++){if(f())return;await new Promise(r=>setTimeout(r,250))}throw Error('Timeout '+name)};
await p.goto('https://gitreverse.com/PRIVATE_OWNER/PRIVATE_REPO?utm_source=PRIVATE_UTM&email=PRIVATE_EMAIL',{referer:'https://github.com/PRIVATE_REF?token=PRIVATE_TOKEN'});
await p.evaluate(()=>{GR.observeNavigation();GR.trackGA4({name:'prompt_generation',mode:'repo'});GR.applyConsent('denied',true)});
assert.equal(log.length,0);
await p.evaluate(()=>GR.applyConsent('granted',true));
await wait(()=>events().some(e=>e.en==='page_view'),'first pageview');
assert.equal(events().filter(e=>e.en==='page_view').length,1);
await p.evaluate(()=>{
GR.observeNavigation();
GR.trackGA4({name:'prompt_generation',mode:'repo',prompt:'PRIVATE_PROMPT'});
GR.trackGA4({name:'prompt_copy',mode:'repo'});
GR.trackGA4({name:'sponsor_click',sponsor:'coderabbit',placement:'prompt-modal',trigger:'post_copy',url:'PRIVATE_AFFILIATE'});
history.pushState({},'', '/PRIVATE_OWNER/PRIVATE_REPO_2?search=PRIVATE_SEARCH');
GR.observeNavigation();GR.observeNavigation();
history.pushState({},'', '/community/make-post?search=PRIVATE_SEARCH');
GR.observeNavigation();
GR.trackGA4({name:'community_download'});
history.pushState({},'', '/website/PRIVATE_SITE?url=https%3A%2F%2Fprivate-site.example%2FPRIVATE_PATH');
GR.observeNavigation();GR.trackGA4({name:'prompt_generation',mode:'website'});
});
await wait(()=>events().some(e=>e.en==='community_download') && events().filter(e=>e.en==='page_view').length>=4 && events().filter(e=>e.en==='prompt_generation').length>=2,'all events');

assert.equal(events().filter(e=>e.en==='page_view').length,4);
assert.equal(events().filter(e=>e.en==='prompt_generation').length,2);
assert.equal(events().filter(e=>e.en==='prompt_copy').length,1);
assert.equal(events().filter(e=>e.en==='sponsor_click').length,1);
assert.equal(events().filter(e=>e.en==='community_download').length,1);
assert(!JSON.stringify(log).includes('PRIVATE_'),'private data in network');
for(const event of events()) { assert(event.dl.startsWith('https://gitreverse.com/')); assert(!event.dl.includes('?')); assert(!event.dl.includes('#')); }
assert(!JSON.stringify(log).includes('G-THV8D1T07P'));
assert.equal(log.filter(l=>l.url.includes('/gtag/js')).length,1);
assert(events().every(e=>e.tid==='G-BD9Z9NHSXF'));
const cookieNames=(await context.cookies()).map(c=>c.name);
assert(cookieNames.includes('gr_ga4_ga'));
assert(cookieNames.includes('gr_ga4_ga_BD9Z9NHSXF'));
assert(!cookieNames.includes('_ga'));
const before=log.length; await p.evaluate(()=>GR.applyConsent('denied',true));
await p.evaluate(()=>{GR.trackGA4({name:'prompt_copy',mode:'repo'});history.pushState({},'', '/library');GR.observeNavigation()});
await new Promise(r=>setTimeout(r,2500));
assert.equal(log.length,before);
assert(!(await context.cookies()).some(c=>c.name.startsWith('gr_ga4')));
console.log('PASS: 4 pageviews, 2 prompt generation events, 1 copy, 1 sponsor click, 1 Community download. No synthetic private values, old tag, or requests after withdrawal. Prefixed cookies removed.');
await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
