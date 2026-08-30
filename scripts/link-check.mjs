import puppeteer from "puppeteer-core";
const B="http://localhost:3000";
const b=await puppeteer.launch({executablePath:"C:/Program Files/Google/Chrome/Application/chrome.exe",headless:true,args:["--no-sandbox","--disable-gpu"]});
const p=await b.newPage(); await p.setViewport({width:1280,height:900});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const pages=["/","/shop","/shop/shoes","/shop/clothes","/product/oxford-leather-derby","/about","/cart","/checkout"];
const found=new Set();
for(const page of pages){
  await p.goto(B+page,{waitUntil:"domcontentloaded",timeout:60000}); await wait(1000);
  const hrefs=await p.evaluate(()=>[...document.querySelectorAll('a[href^="/"]')].map(a=>a.getAttribute('href')));
  hrefs.forEach(h=>found.add(h.split('?')[0]));
}
const results=[];
for(const link of [...found].sort()){
  const r=await p.goto(B+link,{waitUntil:"domcontentloaded",timeout:60000});
  results.push([link, r.status()]);
}
console.log("INTERNAL LINKS FOUND ACROSS THE SITE\n");
for(const [l,s] of results) console.log(`  ${s===200?"OK  ":"DEAD"}  ${String(s).padEnd(4)} ${l}`);
console.log(`\n${results.filter(r=>r[1]!==200).length} dead of ${results.length}`);
await b.close();
