// Optional local browser validation: npm install --no-save --package-lock=false playwright
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const root = path.resolve(__dirname, '../_site');
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpeg':'image/jpeg'};
const server = http.createServer(async (req,res) => {
  try {
    let file = path.join(root, decodeURI(req.url.split('?')[0]));
    if ((await fs.stat(file)).isDirectory()) file=path.join(file,'index.html');
    res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');
    res.end(await fs.readFile(file));
  } catch { res.writeHead(404); res.end('Not found'); }
});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin=`http://127.0.0.1:${server.address().port}`;
  const browser=await chromium.launch({channel:'msedge',headless:true});
  try {
    for(const width of [375,1440]) {
      const context=await browser.newContext({viewport:{width,height:900}});
      const page=await context.newPage();
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      for(const route of ['/','/about.html','/projects.html','/credentials.html','/resume.html','/projects/cuny-nyc-open-data-lab/']) {
        await page.goto(origin+route,{waitUntil:'networkidle'});
        assert.equal(await page.locator('h1').count(),1,route);
        assert(await page.locator('h1').isVisible(),`Invisible heading: ${route}`);
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),`Horizontal overflow ${width}px ${route}`);
        assert(await page.locator('link[rel=canonical]').getAttribute('href'),route);
      }
      await page.goto(origin+'/credentials.html');
      await page.locator('[data-certificate-image]').first().click();
      assert(await page.locator('#certificate-dialog').evaluate(d=>d.open),'Certificate dialog must open');
      await page.keyboard.press('Escape');
      assert(!await page.locator('#certificate-dialog').evaluate(d=>d.open),'Certificate dialog must close');
      if(width === 375) {
        await page.goto(origin+'/projects/cuny-nyc-open-data-lab/');
        await page.locator('#nav-toggle').click();
        assert.equal(await page.locator('.nav-mobile-actions a').getAttribute('href'),'/resume.html');
      }
      assert.deepEqual(errors,[]);
      await context.close();
      console.log(`Browser checks passed at ${width}px.`);
    }
    const context=await browser.newContext({javaScriptEnabled:false});
    const page=await context.newPage();
    for(const [route,text] of [['/projects.html','CUNY NYC Open Data Lab'],['/credentials.html','NSF AI Mobile Game Development Bootcamp'],['/resume.html','Java (primary language)']]) {
      await page.goto(origin+route);
      assert(await page.getByText(text,{exact:false}).first().isVisible(),`Content missing without JS: ${route}`);
    }
    await context.close();
    console.log('Published project, credential, and resume content remains visible without JavaScript.');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
