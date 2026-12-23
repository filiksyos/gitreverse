const {chromium}=require('playwright'),{readFileSync,existsSync,statSync}=require('fs'),assert=require('assert/strict'),path=require('path');
if(!process.env.GA4_TAG_FIXTURE) throw new Error('Set GA4_TAG_FIXTURE to a local Google tag JS fixture.');
const root=process.cwd(),tag=readFileSync(process.env.GA4_TAG_FIXTURE);
(async()=>{
const browser=await chromium.launch({...(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {}),headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
const c=await browser.newContext(),logs=[];
await c.route('**/*', async r=>{
 const q=r.request(),u=new URL(q.url());
 if(u.hostname==='gitreverse.com'){
  let file;
  if(u.pathname==='/')file=root+'/.next/server/app/index.html';
  else if(u.pathname==='/community/make-post')file=root+'/.next/server/app/community/make-post.html';
  else if(u.pathname==='/community')file=root+'/.next/server/app/community.html';
  else if(u.pathname.startsWith('/_next/static/'))file=root+'/.next'+u.pathname.slice(6);
  else if(u.pathname.startsWith('/ga4-frame.'))file=root+'/public'+u.pathname;
  else {file=root+'/public'+u.pathname; if(!existsSync(file))return r.fulfill({status:404,body:''});}
  if(!existsSync(file)||!statSync(file).isFile()) {console.log('missing',u.pathname,file);return r.fulfill({status:404,body:''})}
  let ct=({'.js':'application/javascript','.css':'text/css','.html':'text/html','.woff2':'font/woff2','.mp4':'video/mp4','.png':'image/png','.svg':'image/svg+xml'})[path.extname(file)]||'application/octet-stream';
  if(file.endsWith('.mp4'))return r.fulfill({status:200,body:'TEST',contentType:ct});
  return r.fulfill({body:readFileSync(file),contentType:ct,headers:file.endsWith('ga4-frame.html')?{'referrer-policy':'no-referrer'}:{}});
 }
 if(u.hostname.includes('google-analytics.com')||u.hostname.includes('googletagmanager.com')||u.hostname.includes('analytics.google.com')){
 logs.push({url:q.url(),body:q.postData(),referer:q.headers().referer||''});
 if(u.pathname==='/gtag/js')return r.fulfill({body:tag,contentType:'application/javascript'});
 return r.fulfill({status:204,headers:{'access-control-allow-origin':'*'}});
 }
 return r.abort();
});
const p=await c.newPage();p.on('pageerror',e=>console.log('page error',e.message));const wait=async(fn,l)=>{for(let i=0;i<100;i++){if(fn())return;await new Promise(r=>setTimeout(r,200))}throw Error('Timed out: '+l)};
const ev=()=>logs.filter(l=>l.url.includes('/collect')).flatMap(l=>{const common=Object.fromEntries(new URL(l.url).searchParams);let lines=(l.body||'').split('\n').filter(Boolean);return lines.length?lines.map(x=>({...common,...Object.fromEntries(new URLSearchParams(x))})):[common]});
await p.goto('https://gitreverse.com/?search=PRIVATE_TEST',{waitUntil:'domcontentloaded'});
await p.getByRole('button',{name:'Reject',exact:true}).waitFor({timeout:15000});
assert.equal(logs.length,0);
await p.getByRole('button',{name:'Reject',exact:true}).click();await p.getByRole('button',{name:'Analytics preferences',exact:true}).waitFor();
assert.equal(logs.length,0);
await p.getByRole('button',{name:'Analytics preferences',exact:true}).click();
await p.getByRole('button',{name:'Accept analytics',exact:true}).click();
await wait(()=>ev().filter(e=>e.en==='page_view').length===1,'home pageview');
assert.equal(ev().find(e=>e.en==='page_view').dl,'https://gitreverse.com/');
await p.goto('https://gitreverse.com/community/make-post?email=PRIVATE_TEST',{waitUntil:'domcontentloaded'});
await p.getByRole('link',{name:'Download video',exact:true}).waitFor();
await wait(()=>ev().filter(e=>e.en==='page_view').length===2,'community pageview');
await p.getByRole('link',{name:'Download video',exact:true}).click();
await wait(()=>ev().some(e=>e.en==='community_download'),'download');
await p.getByRole('button',{name:'Analytics preferences',exact:true}).click();
const count=logs.length;
await p.getByRole('button',{name:'Reject',exact:true}).click();
await p.reload({waitUntil:'domcontentloaded'});
await p.getByRole('button',{name:'Analytics preferences',exact:true}).waitFor();
await new Promise(r=>setTimeout(r,1500));
assert.equal(logs.length,count);
assert(!JSON.stringify(logs).includes('PRIVATE_TEST'));
assert(!JSON.stringify(logs).includes('G-THV8D1T07P'));
assert.equal(ev().filter(e=>e.en==='page_view').length,2);
assert.equal(ev().filter(e=>e.en==='community_download').length,1);
console.log('PASS built home + Community download UI, persistent reject/withdrawal and no leaked synthetic private fields.');
await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
