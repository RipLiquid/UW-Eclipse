const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const path = require("node:path");
const fs = require("node:fs");
(async () => {
  const browser = await chromium.launch({channel:"chromium",headless:true});
  try {
    for(const size of [{width:1440,height:900},{width:390,height:844}]){
      const page=await browser.newPage({viewport:size});
      await page.goto(pathToFileURL(path.resolve("docs/index.html")).href);
      await page.locator("#course-preview").evaluate(img=>img.decode());
      if (process.argv.includes("--screenshots")) await page.screenshot({path: path.join(require("node:os").tmpdir(),"uw-site-"+size.width+".png"), fullPage:true});
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      for (const [mode, name] of [["oled","OLED Dark"],["nord","Nord"],["dracula","Dracula"],["midnight","Midnight"],["github","GitHub Dark"]]) {
        await page.getByRole("button",{name,exact:true}).click();
        assert.equal(await page.locator("#course-preview").getAttribute("src"),`assets/math137-waterloo-${mode}.png`);
        assert.equal(await page.getByRole("button",{name,exact:true}).getAttribute("aria-pressed"),"true");
        assert.match(await page.locator("#course-preview").getAttribute("alt"), new RegExp(name));
        await page.locator("#course-preview").evaluate(img=>img.decode());
      }
      const slider = page.getByRole("slider", {name:"Preview theme"});
      await slider.focus();
      await page.keyboard.press("End");
      assert.equal(await slider.getAttribute("aria-valuetext"), "Midnight");
      assert.equal(await page.locator("#active-palette").innerText(), "Midnight");
      await page.keyboard.press("ArrowLeft");
      assert.match(await page.locator("#course-preview").getAttribute("src"), /dracula/);
      await page.keyboard.press("Home");
      const bar = await slider.boundingBox();
      await page.mouse.move(bar.x + 11, bar.y + bar.height / 2);
      await page.mouse.down();
      await page.mouse.move(bar.x + bar.width / 2, bar.y + bar.height / 2, {steps: 6});
      await page.mouse.up();
      assert.equal(await slider.getAttribute("aria-valuetext"), "Nord");
      assert.match(await page.locator("#course-preview").getAttribute("src"), /nord/);
      assert.equal(await page.getByRole("link",{name:/Add to Chrome/}).count(), 2);
      assert.ok((await page.getByRole("link",{name:/Add to Chrome/}).first().getAttribute("href")).includes("nbhmjlgidjbcmlnbieoafhjnaebioeoh"));
      await page.locator("summary").first().click();
      assert.equal(await page.locator("details").first().getAttribute("open"),"");
      await page.addScriptTag({path:require.resolve("axe-core/axe.min.js")});
      const issues=await page.evaluate(async()=> (await axe.run({runOnly:["wcag2a","wcag2aa","wcag21a","wcag21aa"]})).violations.map(v=>v.id));
      assert.deepEqual(issues,[]);
      const schema = await page.locator('script[type="application/ld+json"]').evaluateAll(nodes=>nodes.map(node=>JSON.parse(node.textContent)));
      assert.equal(schema.find(item=>item["@type"]==="SoftwareApplication").softwareVersion, JSON.parse(fs.readFileSync("manifest.json")).version);
      const sitemap = fs.readFileSync("docs/sitemap.xml","utf8");
      for (const file of ["install.html","themes.html","changelog.html","privacy.html"]) {
        await page.goto(pathToFileURL(path.resolve("docs",file)).href);
        assert.equal(await page.locator('link[rel="canonical"]').getAttribute("href"),"https://uweclipse.com/"+file);
        assert.ok(sitemap.includes("https://uweclipse.com/"+file));
        assert.equal(await page.locator("h1").count(),1);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
        const links=await page.locator("a[href]").evaluateAll(nodes=>nodes.map(a=>a.getAttribute("href")));
        for (const link of links.filter(href=>href.endsWith(".html"))) assert.ok(fs.existsSync(path.join("docs",link)));
        await page.addScriptTag({path:require.resolve("axe-core/axe.min.js")});
        const violations=await page.evaluate(async()=> (await axe.run({runOnly:["wcag2a","wcag2aa","wcag21a","wcag21aa"]})).violations.map(v=>v.id));
        assert.deepEqual(violations,[],file);
      }
      await page.close();
      console.log(size.width+"px: palette toggle, FAQ, privacy, layout and accessibility passed");
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
