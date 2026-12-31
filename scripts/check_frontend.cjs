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
      if(welcome.height<welcome.vh-1||welcome.top>1||!welcome.cueInside||!welcome.bubbleInside||!welcome.source.endsWith('koko-portrait-still.webp')||welcome.loaded!==352)failures.push({theme,width,url,test:'Welcome full-screen, responsive and reduced-motion image',welcome});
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
 // The graph and catalogue must consume the same book data after additions.
 const books=JSON.parse(fs.readFileSync(path.join(root,'library-data.json'),'utf8')).entries.filter(r=>r.type==='book');
 const reading=await browser.newContext({viewport:{width:1280,height:900},locale:'en-US',reducedMotion:'reduce'});
 await reading.addInitScript(()=>localStorage.setItem('dbv-language-v1','en'));
 await reading.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
 const readingPage=await reading.newPage();
 await readingPage.goto(origin+'library.html',{waitUntil:'domcontentloaded'});
 await readingPage.waitForFunction(count=>Number(document.getElementById('book-total')?.textContent)===count,books.length,{timeout:15000});
 const rendered=await readingPage.locator('.record-title').allTextContents();
 for(const book of books)if(!rendered.includes(book.title))failures.push({test:'Book appears in library',title:book.title});
 await readingPage.goto(origin+'knowledge-graph.html',{waitUntil:'domcontentloaded'});
 await readingPage.waitForFunction(count=>Number(document.querySelector('#graph-filters label:has(input[data-kind="book"]) small')?.textContent)===count,books.length,{timeout:20000});
 const example=books.find(b=>b.id==='hillier-space-syntax')||books.at(-1);
 await readingPage.locator('#graph-search').fill(example.title);
 const result=readingPage.locator('#graph-results').getByRole('button',{name:example.title,exact:true});
 if(await result.count()!==1)failures.push({test:'Book searchable in knowledge graph',title:example.title});
 else{
   await result.click();
   if(!await readingPage.locator('#graph-details').getByRole('link',{name:'Open source',exact:false}).count())failures.push({test:'Graph book has source link',title:example.title});
 }
 await reading.close();
 // Test the viewport reveal separately from the reduced-motion accessibility audit.
 for(const width of [1280,375]){
   const animated=await browser.newContext({viewport:{width,height:900},reducedMotion:'no-preference',locale:'en-US'});
   await animated.addInitScript(()=>{
     localStorage.setItem('dbv-language-v1','en');
     window.__sectionReveals=[];
     const animate=Element.prototype.animate;
     Element.prototype.animate=function(...args){
       const section=this.closest('#homepage > section');
       if(section)window.__sectionReveals.push({section:section.id,element:this,frames:args[0],options:args[1]});
       return animate.apply(this,args);
     };
   });
   await animated.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
   const motionPage=await animated.newPage();
   await motionPage.goto(origin+'index.html',{waitUntil:'domcontentloaded'});
   const dog=await motionPage.locator('.koko-dog img').evaluate(async e=>{await e.decode();return {source:e.currentSrc,w:e.naturalWidth,h:e.naturalHeight};});
   if(!dog.source.endsWith('koko-portrait-still.webp')||dog.w!==352||dog.h!==352)failures.push({test:'Still Koko portrait selected and decoded in normal motion mode',width,dog});
   const selectors=['#home .practice-intro','#approach .practice-grid > :first-child','#project-list > :first-child','#project-list > :last-child'];
   for(const selector of selectors){
     await motionPage.locator(selector).evaluate(e=>e.scrollIntoView({behavior:'instant',block:'start'}));
     try{await motionPage.waitForFunction(sel=>window.__sectionReveals.some(r=>r.element===document.querySelector(sel)),selector,{timeout:3000});}
     catch{failures.push({test:'Content block reveal on scroll',width,selector});}
   }
   const bad=await motionPage.evaluate(()=>window.__sectionReveals.some(r=>r.element.matches('section,h1,h2,.sectionhead,.filters,.view-controls')||r.frames[0].opacity!==0.04||r.frames[0].transform!=='translateY(64px)'||r.options.duration!==1000));
   if(bad)failures.push({test:'Only content blocks receive the specified reveal',width});
   await motionPage.locator('#home .practice-intro').evaluate(e=>e.scrollIntoView({behavior:'instant',block:'start'}));
   await motionPage.waitForTimeout(1100);
   const count=await motionPage.evaluate(()=>window.__sectionReveals.filter(r=>r.element===document.querySelector('#home .practice-intro')).length);
   if(count!==1)failures.push({test:'Reveal runs only once',width,count});
   await motionPage.emulateMedia({reducedMotion:'reduce'});
   await motionPage.locator('#contact').evaluate(e=>e.scrollIntoView({behavior:'instant',block:'start'}));
   await motionPage.waitForTimeout(700);
   if(await motionPage.evaluate(()=>window.__sectionReveals.some(r=>r.section==='contact')))failures.push({test:'Reduced-motion change disables new reveals',width});
   if(await motionPage.evaluate(()=>document.getAnimations().some(a=>a.id==='portfolio-section-reveal')))failures.push({test:'Reduced-motion change cancels motion',width});
   await animated.close();
 }
 await browser.close();
 console.log(JSON.stringify({checks,failures,axeFindings},null,2));
 if(failures.length||axeFindings.length)process.exitCode=1;
})().catch(err=>{console.error(err);process.exitCode=1});
