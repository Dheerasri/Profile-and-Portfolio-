/* Run against a full checkout: npm install --no-save --no-package-lock playwright @axe-core/playwright
   npx playwright install chromium; python3 -m http.server 8765
   node scripts/check_frontend.cjs */
const {chromium}=require('playwright');
const {AxeBuilder}=require('@axe-core/playwright');
const fs=require('node:fs');const path=require('node:path');
const root=path.resolve(__dirname,'..'),origin='http://127.0.0.1:8765/';
const pages=fs.readdirSync(root).filter(x=>x.endsWith('.html')).sort(),urls=[...pages,'index.html#project/phenoregions'];
(async()=>{
 const browser=await chromium.launch({headless:true});
 const failures=[],axeFindings=[];let checks=0;
 for(const theme of ['light','dark']){
  const context=await browser.newContext({locale:'en-US',reducedMotion:'reduce'});
  await context.addInitScript(t=>localStorage.setItem('dbv-theme-v1',t),theme);
  // External map services and IP lookup are not required for local layout tests.
  await context.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
  const page=await context.newPage();
  let errors=[];page.on('pageerror',e=>errors.push(String(e)));
  for(const width of [320,375,768,1280]){
   await page.setViewportSize({width,height:900});
   for(const url of urls){
    errors=[];
    await page.goto(origin+url,{waitUntil:'domcontentloaded'});
    await page.waitForTimeout(100);
    const status=await page.evaluate(()=>({viewport:innerWidth,scrollWidth:document.documentElement.scrollWidth,main:document.querySelectorAll('main').length, missingAlt:[...document.querySelectorAll('img:not([alt])')].length}));
    checks++;
    if(status.scrollWidth>status.viewport+1||status.main!==1||status.missingAlt||errors.length)failures.push({theme,width,url,status,errors:[...errors]});
    if(url==='index.html'){
      await page.locator('.koko-dog img').evaluate(e=>e.decode());
      const welcome=await page.locator('#koko-welcome').evaluate(e=>{
        const i=e.querySelector('img'),cue=e.querySelector('.koko-scroll').getBoundingClientRect(),box=e.getBoundingClientRect(),bubble=e.querySelector('.koko-thought').getBoundingClientRect();
        return {height:box.height,vh:innerHeight,top:scrollY,cueInside:cue.bottom<=box.bottom+1,bubbleInside:bubble.left>=0&&bubble.right<=innerWidth+1,source:i.currentSrc,loaded:i.naturalWidth};
      });
      if(welcome.height<welcome.vh-1||welcome.top>1||!welcome.cueInside||!welcome.bubbleInside||!welcome.source.endsWith('koko-still.webp')||welcome.loaded!==352)failures.push({theme,width,url,test:'Welcome full-screen, responsive and reduced-motion image',welcome});
      await page.locator('.koko-scroll').focus();await page.keyboard.press('Enter');await page.waitForTimeout(100);
      if(!page.url().endsWith('#home')||await page.evaluate(()=>scrollY)<welcome.vh-150)failures.push({theme,width,url,test:'Keyboard scroll down to existing homepage'});
      for(const view of ['gallery','list']){
        await page.locator('[data-view="'+view+'"]').click();
        const cards=await page.locator('#project-list .project').evaluateAll(elements=>elements.map(card=>{
          const thumb=card.querySelector(':scope > .hero-crop,:scope > img');
          if(!thumb)return null;
          const box=thumb.getBoundingClientRect(),ratio=getComputedStyle(thumb).aspectRatio.split('/').map(Number);
          return {project:card.getAttribute('href'),w:box.width,h:box.height,expected:ratio.length===2?ratio[0]/ratio[1]:null};
        }).filter(Boolean));
        for(const card of cards){if(!card.expected||card.w<=0||Math.abs(card.h-card.w/card.expected)>3)failures.push({theme,width,url,view,test:'Project thumbnail aspect ratio',card});}
      }
      await page.locator('[data-view="gallery"]').click();
    }
    if(url==='index.html#project/phenoregions'&&!await page.locator('#koko-welcome').isHidden())failures.push({theme,width,url,test:'Direct project skips welcome'});
    // Two extreme viewports in both themes for automated WCAG rules.
    if(width===320||width===1280){
      const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
      for(const rule of result.violations)axeFindings.push({theme,width,url,rule:rule.id,impact:rule.impact,nodes:rule.nodes.map(n=>n.target)});
    }
   }
  }
  await page.setViewportSize({width:320,height:900});
  await page.goto(origin+'index.html');
  await page.locator('.menu').focus();await page.keyboard.press('Enter');
  if(await page.locator('.menu').getAttribute('aria-expanded')!=='true')failures.push({theme,test:'Open mobile menu'});
  await page.keyboard.press('Escape');
  if(await page.locator('.menu').getAttribute('aria-expanded')!=='false'||!await page.locator('.menu').evaluate(e=>e===document.activeElement))failures.push({theme,test:'Escape closes menu and restores focus'});
  await page.goto(origin+'photography.html');
  const photo=page.locator('.gallery a').first();await photo.focus();await page.keyboard.press('Enter');
  if(!await page.locator('#photo-viewer').evaluate(e=>e.open))failures.push({theme,test:'Open photo via keyboard'});
  await page.keyboard.press('Tab');if(!await page.locator('#photo-viewer').evaluate(e=>e.contains(document.activeElement)))failures.push({theme,test:'Photo dialog focus trap'});
  await page.keyboard.press('Escape');
  if(await page.locator('#photo-viewer').evaluate(e=>e.open)||!await photo.evaluate(e=>e===document.activeElement))failures.push({theme,test:'Photo dialog escape and focus restore'});
  await context.close();
 }
 // Test motion in a dedicated context; the main audit uses reduced motion.
 const animated=await browser.newContext({viewport:{width:1280,height:900},reducedMotion:'no-preference',locale:'en-US'});
 await animated.addInitScript(()=>{
   localStorage.setItem('dbv-language-v1','en');
   window.__sectionReveals=[];
   const animate=Element.prototype.animate;
   Element.prototype.animate=function(...args){
     if(this.matches('#homepage > section'))window.__sectionReveals.push(this.id);
     return animate.apply(this,args);
   };
 });
 await animated.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
 const motionPage=await animated.newPage();
 await motionPage.goto(origin+'index.html',{waitUntil:'domcontentloaded'});
 // Scroll naturally into two sections without clicking or changing their layout.
 for(const id of ['home','approach']){
   await motionPage.locator('#'+id).evaluate(e=>e.scrollIntoView({behavior:'instant',block:'start'}));
   try{await motionPage.waitForFunction(id=>window.__sectionReveals.includes(id),id,{timeout:3000});}
   catch{failures.push({test:'Section reveal on scroll',section:id});}
 }
 await motionPage.waitForTimeout(500);
 await motionPage.locator('#home').evaluate(e=>e.scrollIntoView({behavior:'instant',block:'start'}));
 await motionPage.waitForTimeout(500);
 const count=await motionPage.evaluate(()=>window.__sectionReveals.filter(x=>x==='home').length);
 if(count!==1)failures.push({test:'Reveal runs only once',count});
 await motionPage.emulateMedia({reducedMotion:'reduce'});
 await motionPage.locator('#contact').evaluate(e=>e.scrollIntoView({behavior:'instant',block:'start'}));
 await motionPage.waitForTimeout(400);
 if(await motionPage.evaluate(()=>window.__sectionReveals.includes('contact')))failures.push({test:'Reduced-motion change disables new reveals'});
 await animated.close();
 await browser.close();
 console.log(JSON.stringify({checks,failures,axeFindings},null,2));
 if(failures.length||axeFindings.length)process.exitCode=1;
})().catch(err=>{console.error(err);process.exitCode=1});
