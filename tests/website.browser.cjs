const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const path = require("node:path");
(async () => {
  const browser = await chromium.launch({channel:"chromium",headless:true});
  try {
    for(const size of [{width:1440,height:900},{width:390,height:844}]){
      const page=await browser.newPage({viewport:size});
      await page.goto(pathToFileURL(path.resolve("docs/index.html")).href);
      await page.locator("#course-preview").evaluate(img=>img.decode());
      if (process.argv.includes("--screenshots")) await page.screenshot({path: path.join(require("node:os").tmpdir(),"uw-site-"+size.width+".png"), fullPage:true});
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      await page.getByRole("button",{name:"OLED Dark"}).click();
      assert.equal(await page.locator("#course-preview").getAttribute("src"),"assets/math137-waterloo-oled.png");
      assert.equal(await page.getByRole("button",{name:"OLED Dark"}).getAttribute("aria-pressed"),"true");
      await page.locator("#course-preview").evaluate(img=>img.decode());
      await page.getByRole("button",{name:"GitHub Dark"}).click();
      assert.equal(await page.locator("#course-preview").getAttribute("src"),"assets/math137-waterloo-github.png");
      await page.locator("#course-preview").evaluate(img=>img.decode());
      await page.locator("summary").first().click();
      assert.equal(await page.locator("details").first().getAttribute("open"),"");
      await page.addScriptTag({path:require.resolve("axe-core/axe.min.js")});
      const issues=await page.evaluate(async()=> (await axe.run({runOnly:["wcag2a","wcag2aa","wcag21a","wcag21aa"]})).violations.map(v=>v.id));
      assert.deepEqual(issues,[]);
      await page.goto(pathToFileURL(path.resolve("docs/privacy.html")).href);
      assert.equal(await page.title(),"Privacy Policy – UW Eclipse");
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      await page.close();
      console.log(size.width+"px: palette toggle, FAQ, privacy, layout and accessibility passed");
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
