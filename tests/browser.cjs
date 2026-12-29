const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),http=require("node:http");
const {chromium}=require("playwright");
const root=path.resolve(__dirname,"../site"),prefix="/grapheme-field-register/";
const known=new Set(fs.readdirSync(root,{recursive:true})
  .filter(f=>fs.statSync(path.join(root,f)).isFile()));
const mime={".html":"text/html",".mjs":"text/javascript",".css":"text/css",
  ".svg":"image/svg+xml",".xml":"application/xml",".txt":"text/plain"};
const server=http.createServer((req,res)=>{
  const u=new URL(req.url,"http://localhost");
  let file=u.pathname===prefix?"index.html":
    u.pathname.startsWith(prefix)?u.pathname.slice(prefix.length):"";
  const ok=known.has(file);
  if(!ok)file="404.html";
  res.writeHead(ok?200:404,{"Content-Type":mime[path.extname(file)]||"text/plain"});
  res.end(fs.readFileSync(path.join(root,file)));
});

async function run(browser,url,width,motion){
  const c=await browser.newContext({viewport:{width,height:900},
    hasTouch:width<=390,reducedMotion:motion});
  const p=await c.newPage(),errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  assert.equal((await p.goto(url)).status(),200);
  const read=id=>p.locator("#"+id).textContent();
  const value=id=>p.locator("#"+id).inputValue();
  const click=async id=>{
    if(width<=390)await p.locator("#"+id).tap();
    else await p.locator("#"+id).click();
  };
  await p.waitForFunction(()=>document.getElementById("tiles").children.length===4);
  assert.equal(await read("applied-receipt"),
    "4 clusters · 5 code points · 5 UTF-16 units · 6 UTF-8 bytes · raw · raw 5 units");
  assert.equal(await p.locator("#tiles>div").count(),4);
  const row=()=>p.locator("#rows tr").last().locator("td").allTextContents();
  assert.deepEqual(await row(),["é","3","5","U+0065 U+0301","3"]);
  await p.locator("#mode").selectOption("NFC");
  assert.match(await read("draft-receipt"),/4 clusters · 4 code points · 4 UTF-16 units · 5 UTF-8 bytes/);
  assert.match(await read("applied-receipt"),/5 code points/);
  await click("apply");assert.deepEqual(await row(),["é","3","4","U+00E9","2"]);
  assert.equal(await read("history"),"1");
  await click("undo");assert.equal(await value("mode"),"raw");
  await click("preset-2");
  assert.match(await read("draft-receipt"),/1 clusters · 7 code points · 11 UTF-16 units · 25 UTF-8 bytes/);
  await click("apply");assert.equal(await p.locator("#tiles>div").count(),1);
  await click("preset-3");
  assert.match(await read("draft-receipt"),/1 clusters · 2 code points · 4 UTF-16 units · 8 UTF-8 bytes/);
  await click("preset-4");await click("apply");
  assert.deepEqual(await p.locator("#rows tr").nth(1).locator("td").allTextContents(),
    ["CRLF","1","3","U+000D U+000A","2"]);
  await p.locator("#raw").focus();await p.keyboard.press("ControlOrMeta+a");
  await p.keyboard.press("Backspace");
  assert.match(await read("draft-receipt"),/0 clusters · 0 code points/);
  await click("apply");assert.equal(await p.locator("#tiles>div").count(),0);
  await p.locator("#raw").evaluate(el=>{
    el.value=String.fromCharCode(0xd800);
    el.dispatchEvent(new Event("input",{bubbles:true}));
  });
  assert.equal(await read("draft-receipt"),"Invalid input");
  assert.ok(await p.locator("#apply").isDisabled());
  await click("reset");assert.equal(await read("history"),"0");
  const layout=await p.evaluate(()=>({viewport:innerWidth,
    width:document.documentElement.scrollWidth,table:document.querySelector(".tablewrap").clientWidth,
    tableScroll:document.querySelector(".tablewrap").scrollWidth}));
  assert.ok(layout.width<=layout.viewport,JSON.stringify({width,motion,layout}));
  if(width<=390)assert.ok(layout.tableScroll>layout.table);
  assert.equal((await p.goto(url+"absent")).status(),404);
  assert.deepEqual(errors,[]);
  await c.close();
}
(async()=>{
  assert.ok(process.env.CHROMIUM_PATH);
  await new Promise(r=>server.listen(0,"127.0.0.1",r));
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
    headless:true,args:["--no-sandbox"]});
  try{
    for(const width of [1280,768,390,320]){
      for(const motion of ["reduce","no-preference"]){
        await run(browser,"http://127.0.0.1:"+server.address().port+prefix,width,motion);
      }
    }
    const unsupported=await browser.newPage();
    await unsupported.addInitScript(()=>{Intl.Segmenter=undefined;});
    await unsupported.goto("http://127.0.0.1:"+server.address().port+prefix);
    assert.match(await unsupported.locator("#status").textContent(),/unavailable/);
    assert.ok(await unsupported.locator("#apply").isDisabled());
    await unsupported.close();
  }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
