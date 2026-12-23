import assert from "node:assert/strict";
import test from "node:test";

process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID = "a1234567-1234-1234-1234-a123456789ab";
import { safePage, safeReferrer, navigationKey, safeEvent, validWebsiteId, observeUmamiNavigation, trackUmami, setUmamiOptOut } from "../lib/umami";

test("safe paths and titles never disclose repositories or pasted websites", () => {
  assert.deepEqual(safePage("/foo/private-repo"), {url:"/repo/reverse",title:"Repository reverse"});
  assert.deepEqual(safePage("/website/sensitive.example"),{url:"/website/reverse",title:"Website reverse"});
  assert.deepEqual(safePage("/community/make-post"),{url:"/community/make-post",title:"Community – Make post"});
  assert.equal(safePage("/pasted-secret").url,"/other");
  assert.equal(safePage("/privacy").url,"/privacy");
  assert.ok(validWebsiteId("a1234567-1234-1234-1234-a123456789ab"));
  assert.equal(validWebsiteId("secret"),false);
});

test("referrers only transmit allowlisted origins", () => {
  assert.equal(safeReferrer("https://www.google.com/search?q=private"),"https://google.com/");
  assert.equal(safeReferrer("https://google.com.example.com/foo"),"");
  assert.equal(safeReferrer("https://gitreverse.com/private/repo?x=1"),"https://gitreverse.com/");
  assert.equal(safeReferrer("https://customer.example/private"),"");
});

test("only safe categorical events, never arbitrary props", () => {
  assert.deepEqual(safeEvent({name:"prompt_generation",mode:"repo"}),{name:"prompt_generation",data:{mode:"repo"}});
  assert.equal(safeEvent({name:"prompt_copy",mode:"private"} as never),null);
  assert.deepEqual(safeEvent({name:"sponsor_click",sponsor:"coderabbit",placement:"prompt-modal",trigger:"post_copy"}),{
    name:"sponsor_click",data:{sponsor:"coderabbit",placement:"prompt-modal",trigger:"post_copy"}});
  assert.deepEqual(safeEvent({name:"community_download",url:"private"} as never),{name:"community_download",data:{placement:"make-post"}});
  assert.equal(navigationKey("/foo/bar","?x=1"),navigationKey("/foo/bar","?x=2"));
  assert.notEqual(navigationKey("/website/reverse","?url=one"),navigationKey("/website/reverse","?url=two"));
});

test("network requests are cookie-free, sanitized, once per navigation and stop after objection", async (t) => {
  const sent: Array<{url:string; options: RequestInit}> = [];
  const stored = new Map<string,string>();
  const location = {hostname:"gitreverse.com",pathname:"/owner/private-repo",search:"?prompt=secret"};
  const nav = {doNotTrack:"0",globalPrivacyControl:false};
  const fixtures = {
    window:{location,localStorage:{getItem:(key:string)=>stored.get(key)??null,setItem:(key:string,value:string)=>stored.set(key,value),removeItem:(key:string)=>stored.delete(key)}},
    document:{referrer:"https://www.google.com/search?q=private"},
    navigator:nav,
    fetch:async (url:string, options:RequestInit) => { sent.push({url,options}); return {} as Response; },
  };
  for (const [key,value] of Object.entries(fixtures)) {
    const old = Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{configurable:true,value});
    t.after(()=>{ if (old) Object.defineProperty(globalThis,key,old); else Reflect.deleteProperty(globalThis,key); });
  }
  observeUmamiNavigation(); observeUmamiNavigation();
  assert.equal(sent.length,1);
  location.search="?prompt=other"; observeUmamiNavigation(); assert.equal(sent.length,1);
  trackUmami({name:"prompt_copy",mode:"repo"}); trackUmami({name:"prompt_generation",mode:"repo"});
  location.pathname="/community/make-post"; observeUmamiNavigation(); trackUmami({name:"community_download"});
  trackUmami({name:"sponsor_click",sponsor:"coderabbit",placement:"prompt-modal",trigger:"prompt_timer"});
  assert.equal(sent.length,6);
  const data = sent.map(({url,options})=>{
    assert.equal(url,"https://gateway.umami.is/api/send");
    assert.equal(options.credentials,"omit");
    assert.equal(options.referrerPolicy,"no-referrer");
    assert.equal(options.keepalive,true);
    return JSON.parse(options.body as string);
  });
  assert.equal(data[0].payload.url,"/repo/reverse");
  assert.equal(data[0].payload.referrer,"https://google.com/");
  assert.equal(data[3].payload.referrer,"https://gitreverse.com/repo/reverse");
  assert.deepEqual(data.map(x=>x.payload.name),[undefined,"prompt_copy","prompt_generation",undefined,"community_download","sponsor_click"]);
  assert.doesNotMatch(JSON.stringify(data),/private|secret|owner|prompt=|sessionId|visitId|screen|language/);
  assert.equal(stored.size,0);
  nav.globalPrivacyControl=true; trackUmami({name:"community_download"}); assert.equal(sent.length,6);
  nav.globalPrivacyControl=false; nav.doNotTrack="1"; trackUmami({name:"community_download"}); assert.equal(sent.length,6);
  nav.doNotTrack="0"; setUmamiOptOut(true); trackUmami({name:"community_download"}); assert.equal(sent.length,6);
  setUmamiOptOut(false); trackUmami({name:"community_download"}); assert.equal(sent.length,7);
  location.hostname="target.gitreverse.com"; observeUmamiNavigation(); trackUmami({name:"community_download"}); assert.equal(sent.length,7);
});
