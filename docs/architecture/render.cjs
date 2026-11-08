const { chromium } = require('C:/Users/Bobby/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const path = require('path');
(async () => {
  const browser = await chromium.launch({headless:true,channel:'chrome'});
  const page = await browser.newPage({viewport:{width:2600,height:2100},deviceScaleFactor:1.5});
  for (const name of process.argv.slice(2).length ? process.argv.slice(2) : ['01-infrastructure','02-delivery-recovery-technologies','03-connected-infrastructure','05-hearth-infrastructure']) {
    await page.goto('file:///'+path.join(__dirname,name+'.svg').replaceAll('\\','/'));
    await page.locator('svg').screenshot({path:path.join(__dirname,name+'.png')});
    const issues=await page.evaluate(()=>Array.from(document.querySelectorAll('text')).filter(x=>{const r=x.getBBox(), b=x.ownerSVGElement.viewBox.baseVal;return r.x<0||r.x+r.width>b.width||r.y<0||r.y+r.height>b.height;}).map(x=>x.textContent));
    console.log(name, 'canvas overflow:', issues);
  }
  await browser.close();
})();
