const { chromium } = require("playwright");
const { readFileSync, existsSync, statSync } = require("fs");
const path = require("path");
const assert = require("node:assert/strict");
const root = process.cwd();
(async () => {
  const browser = await chromium.launch({
    ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
    headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"]
  });
  try {
    const context = await browser.newContext();
    const requests = [];
    await context.route("**/*", async route => {
      const req = route.request(), url = new URL(req.url());
      if (url.hostname === "gateway.umami.is" && url.pathname === "/api/send") {
        if (req.method() === "OPTIONS") return route.fulfill({status: 204, headers: {"access-control-allow-origin":"*", "access-control-allow-headers":"content-type", "access-control-allow-methods":"POST"}});
        const headers = await req.allHeaders();
        requests.push({body: JSON.parse(req.postData()), cookie: headers.cookie || "", referer: headers.referer || ""});
        return route.fulfill({status: 200, headers: {"access-control-allow-origin":"*"}, contentType:"application/json", body:"{}"});
      }
      if (url.hostname !== "gitreverse.com") return route.abort();
      let file;
      if (url.pathname === "/") file = root + "/.next/server/app/index.html";
      else if (["/community", "/community/make-post", "/privacy"].includes(url.pathname)) file = root + "/.next/server/app" + url.pathname + ".html";
      else if (url.pathname.startsWith("/_next/static/")) file = root + "/.next" + url.pathname.slice(6);
      else file = root + "/public" + url.pathname;
      if (!existsSync(file) || !statSync(file).isFile()) return route.fulfill({status:404,body:""});
      const type = {".js":"application/javascript",".css":"text/css",".html":"text/html",".woff2":"font/woff2",".png":"image/png",".svg":"image/svg+xml",".mp4":"video/mp4"}[path.extname(file)] || "application/octet-stream";
      return route.fulfill({contentType:type,body:file.endsWith(".mp4") ? "TEST" : readFileSync(file)});
    });
    const page = await context.newPage();
    const wait = async (fn, description) => {
      for(let i=0;i<100;i++){ if(fn()) return; await new Promise(resolve=>setTimeout(resolve,200)); }
      throw new Error("Timed out: " + description);
    };
    await page.goto("https://gitreverse.com/?search=PRIVATE_TEST",{waitUntil:"domcontentloaded"});
    await wait(()=>requests.length===1,"home pageview");
    assert.equal(requests[0].body.payload.url,"/");
    await page.goto("https://gitreverse.com/community/make-post?secret=PRIVATE_TEST",{waitUntil:"domcontentloaded"});
    await wait(()=>requests.length===2,"community pageview");
    await page.getByRole("link",{name:"Download video",exact:true}).click();
    await wait(()=>requests.some(r=>r.body.payload.name==="community_download"),"download");
    await page.goto("https://gitreverse.com/privacy",{waitUntil:"domcontentloaded"});
    const check = page.getByRole("checkbox",{name:"Opt out of Umami analytics on this browser"});
    await check.waitFor();
    await wait(()=>requests.length===4,"privacy pageview");
    await check.check();
    const count = requests.length;
    await page.goto("https://gitreverse.com/community/make-post?secret=PRIVATE_TEST",{waitUntil:"domcontentloaded"});
    await page.getByRole("link",{name:"Download video",exact:true}).click();
    await new Promise(resolve=>setTimeout(resolve,1000));
    assert.equal(requests.length,count);
    assert(!JSON.stringify(requests).includes("PRIVATE_TEST"));
    assert(requests.every(r=>r.cookie==="" && r.referer===""));
    assert(!(await context.cookies()).some(c=>/umami|^_ga/.test(c.name)));
    console.log("PASS: browser pageviews + download, no raw paths/query data/cookies/referrer header, and opt-out persists after reload.");
  } finally { await browser.close(); }
})().catch(error=>{ console.error(error); process.exit(1); });
