import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { applyConsent, CONSENT_KEY, GA4_ID, navigationKey, observeNavigation, readConsent, safePage, safeReferrer, supportedHost, trackGA4 } from "../lib/ga4";

test("only neutral page locations, titles and source origins survive", () => {
  assert.deepEqual(safePage("/PRIVATE_OWNER/PRIVATE_REPO"), {
    page_location: "https://gitreverse.com/repo/reverse", page_title: "Repository reverse | GitReverse",
  });
  assert.equal(safePage("/website/PRIVATE_SITE").page_location, "https://gitreverse.com/website/reverse");
  assert.equal(safePage("/designs/PRIVATE_SITE").page_location, "https://gitreverse.com/designs/view");
  assert.equal(safePage("/community/make-post").page_location, "https://gitreverse.com/community/make-post");
  assert.equal(safePage("/PRIVATE_OWNER").page_location, "https://gitreverse.com/other");
  assert.equal(safeReferrer("https://github.com/PRIVATE_OWNER/PRIVATE_REPO?email=person@example.com"), "https://github.com/");
  assert.equal(safeReferrer("https://github.com.evil.test/private"), "");
  assert.equal(safeReferrer("https://private.example.com/hello"), "");
  assert.equal(safeReferrer("https://www.gitreverse.com/PRIVATE_OWNER/PRIVATE_REPO"), "https://gitreverse.com/");
  assert.equal(supportedHost("some-private-site.gitreverse.com"), false);
  assert.equal(navigationKey("/repo/name", "?email=abc"), navigationKey("/repo/name", "?email=def"));
  assert.notEqual(navigationKey("/website/site", "?url=https://site/a"), navigationKey("/website/site", "?url=https://site/b"));
});

test("consent, manual navigation dedupe, event allowlist, withdrawal and reconsent", (t) => {
  const messages: unknown[] = [];
  const stored = new Map<string,string>();
  const listeners = new Map<string,(event: unknown)=>void>();
  let appended = 0;
  let removed = 0;
  const location = {hostname: "gitreverse.com", origin: "https://gitreverse.com", pathname: "/PRIVATE_OWNER/PRIVATE_REPO", search: "?query=PRIVATE_SEARCH"};
  const contentWindow = {postMessage: (data: unknown, target: string) => {
    assert.equal(target, location.origin); messages.push(data);
  }};
  const frame = {contentWindow, remove: () => removed++};
  const globals = {
    window: {
      location,
      localStorage: { getItem: (k: string) => stored.get(k) ?? null, setItem: (k:string,v:string) => stored.set(k,v) },
      addEventListener: (k:string,fn:(event:unknown)=>void) => listeners.set(k,fn),
      removeEventListener: (k:string) => listeners.delete(k),
    },
    document: { referrer: "https://github.com/PRIVATE_REF?email=PRIVATE_EMAIL", cookie: "",
      createElement: () => frame, body: { appendChild: () => appended++ } },
  };
  for (const [key,value] of Object.entries(globals)) {
    const prior = Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{ configurable:true,value });
    t.after(()=> { if(prior) Object.defineProperty(globalThis,key,prior); else Reflect.deleteProperty(globalThis,key); });
  }
  assert.equal(readConsent(),null);
  trackGA4({name:"prompt_generation",mode:"repo"});
  observeNavigation();
  assert.equal(appended,0);
  applyConsent("denied",true);
  assert.equal(readConsent(),"denied");
  trackGA4({name:"prompt_copy",mode:"repo"});
  assert.equal(appended,0);
  applyConsent("granted",true);
  assert.equal(stored.get(CONSENT_KEY),"granted");
  assert.equal(appended,1);
  observeNavigation();
  listeners.get("message")?.({source:{},origin:location.origin,data:{kind:"gr-ga4-ready"}});
  assert.equal(messages.length,0);
  listeners.get("message")?.({source:contentWindow,origin:location.origin,data:{kind:"gr-ga4-ready"}});
  assert.equal(messages.length,1);
  observeNavigation();
  location.search="?query=PRIVATE_NEW_SEARCH";
  observeNavigation();
  assert.equal(messages.length,1);
  location.pathname="/PRIVATE_OWNER/DIFFERENT_REPO";
  observeNavigation();
  assert.equal(messages.length,2);
  // Call sites send only enum fields, and unexpected fields are silently dropped.
  trackGA4({name:"prompt_generation",mode:"repo",prompt:"PRIVATE_PROMPT"} as never);
  trackGA4({name:"prompt_copy",mode:"website"});
  trackGA4({name:"sponsor_click",sponsor:"coderabbit",placement:"prompt-modal",trigger:"post_copy",url:"PRIVATE_AFFILIATE"} as never);
  trackGA4({name:"community_download",url:"PRIVATE_DOWNLOAD"} as never);
  assert.equal(messages.length,6);
  assert(!JSON.stringify(messages).includes("PRIVATE"));
  applyConsent("denied",true);
  assert.equal(removed,1);
  assert.equal((contentWindow as Record<string,unknown>)["ga-disable-"+GA4_ID],true);
  trackGA4({name:"prompt_copy",mode:"repo"});
  observeNavigation();
  assert.equal(messages.length,6);
  assert.equal(appended,1);
});

test("isolated tag refuses untrusted messages, validates parameters, and configures only new stream", () => {
  const posts: unknown[] = [];
  const scripts: {src:string}[] = [];
  let onMessage: (event: unknown)=>void = () => {};
  const parent = { postMessage: (message:unknown) => posts.push(message) };
  const context = {
    window: {} as Record<string,unknown>,
    location: {origin: "https://gitreverse.com", hostname: "gitreverse.com"},
    parent, addEventListener: (name:string, fn:(event:unknown)=>void) => { if(name==="message") onMessage=fn; },
    document: { createElement: () => ({}), head: {appendChild: (node:{src:string})=>scripts.push(node)} },
  };
  vm.runInNewContext(readFileSync("public/ga4-frame.js","utf8"),context);
  assert.equal(posts.length,1);
  assert.equal(scripts.length,0);
  const params = {...safePage("/secret/repo"),page_referrer:"https://github.com/"};
  function send(name:string, data:object, source=parent, origin=context.location.origin) {
    onMessage({source,origin,data:{kind:"gr-ga4-event",name,params:data}});
  }
  send("page_view",params,{} as typeof parent);
  send("sponsor_click",{...params,sponsor:"coderabbit",placement:"repo-card"});
  send("page_view",{...params,page_location:"https://gitreverse.com/secret/repo"});
  send("page_view",{...params,page_referrer:"https://github.com/secret/repo"});
  assert.equal(scripts.length,0);
  send("page_view",params);
  send("prompt_copy",{...params,mode:"repo",prompt:"PRIVATE_PROMPT"});
  send("sponsor_click",{...params,sponsor:"coderabbit",placement:"prompt-modal",trigger:"prompt_timer",link_url:"PRIVATE_AFFILIATE"});
  send("community_download",{...params,placement:"PRIVATE_DOWNLOAD"});
  assert.equal(scripts.length,1);
  assert.equal(scripts[0].src,"https://www.googletagmanager.com/gtag/js?id="+GA4_ID);
  const commands=Array.from(context.window.dataLayer as unknown[][], x=>Array.from(x));
  const config=commands.find(x=>x[0]==="config")!;
  assert.equal(config[1],GA4_ID);
  assert.equal((config[2] as Record<string,unknown>).send_page_view,false);
  assert.deepEqual(commands.filter(x=>x[0]==="event").map(x=>x[1]),["page_view","prompt_copy","sponsor_click","community_download"]);
  assert(!JSON.stringify(commands).includes("PRIVATE"));
  assert(!JSON.stringify(commands).includes("G-THV8D1T07P"));
  context.window["ga-disable-"+GA4_ID]=true;
  send("page_view",params);
  assert.equal((context.window.dataLayer as unknown[][]).length,commands.length);
});
