(() => {
  'use strict';
  const base = new URL('.', document.currentScript.src);
  const supported = ['en','nl','kn'];
  const page = location.pathname.split('/').pop() || 'index.html';
  const prefKey = 'dbv-language-v1';
  const sessionKey = 'dbv-country-v1';
  const safeGet = (s,k) => {try{return s().getItem(k)}catch{return null}};
  const safeSet = (s,k,v) => {try{s().setItem(k,v)}catch{}};
  const pref = safeGet(()=>localStorage,prefKey);
  let language = 'en', dictionary = Object.create(null), observer, revision = 0;
  let selector, notice;
  const originals = new WeakMap(), originalAttrs = new WeakMap();
  const normalize = s => s.replace(/\s+/gu,' ').trim();
  const ignore = 'script,style,noscript,code,pre,textarea,[data-original-language],.locale-switch,.leaflet-control-attribution';
  const has = (key) => Object.prototype.hasOwnProperty.call(dictionary,key);
  const rulesNL = [
    [/^Class (\d+)$/u, m=>'Klasse '+m[1]],
    [/^Slide (\d+) \/ (\d+)$/u,m=>'Dia '+m[1]+' / '+m[2]],
    [/^(\d+) regions$/u,m=>m[1]+' regio’s'],
    [/^(.+) partition with (\d+) regions$/u,m=>translate(m[1])+'-partitie met '+m[2]+' regio’s'],
    [/^Open full-size (.+)$/u,m=>'Open op volledige grootte: '+translate(m[1])],
    [/^Open full image: (.+)$/u,m=>'Open volledige afbeelding: '+translate(m[1])],
    [/^View photograph: (.+)$/u,m=>'Bekijk foto: '+translate(m[1])],
    [/^(.+) vision — rendered from the original classified UTM raster\.$/u,m=>'Visie '+translate(m[1])+' — weergegeven vanuit het oorspronkelijke geclassificeerde UTM-raster.'],
    [/^(.+) classified suitability raster$/u,m=>'Geclassificeerd geschiktheidsraster — '+translate(m[1])],
    [/^(.+) · Original Stage 1 group study, 2024\. Select a theme or open the sheet at full size\.$/u,m=>translate(m[1])+' · Oorspronkelijk groepsonderzoek fase 1, 2024. Selecteer een thema of open het blad op volledige grootte.'],
    [/^(.+) · Original FEP-SENSE advisory map\. Click to open full-size\.$/u,m=>translate(m[1])+' · Oorspronkelijke FEP-SENSE-advieskaart. Klik om op volledige grootte te openen.']
  ];
  const rulesKN = [
    [/^Class (\d+)$/u,m=>'ವರ್ಗ '+m[1]],
    [/^Slide (\d+) \/ (\d+)$/u,m=>'ಸ್ಲೈಡ್ '+m[1]+' / '+m[2]],
    [/^(\d+) regions$/u,m=>m[1]+' ಪ್ರದೇಶಗಳು'],
    [/^(.+) partition with (\d+) regions$/u,m=>translate(m[1])+' ವಿಭಾಗ: '+m[2]+' ಪ್ರದೇಶಗಳು'],
    [/^Open full-size (.+)$/u,m=>'ಪೂರ್ಣ ಗಾತ್ರದಲ್ಲಿ ತೆರೆಯಿರಿ: '+translate(m[1])],
    [/^Open full image: (.+)$/u,m=>'ಪೂರ್ಣ ಚಿತ್ರ ತೆರೆಯಿರಿ: '+translate(m[1])],
    [/^View photograph: (.+)$/u,m=>'ಛಾಯಾಚಿತ್ರ ವೀಕ್ಷಿಸಿ: '+translate(m[1])],
    [/^(.+) vision — rendered from the original classified UTM raster\.$/u,m=>translate(m[1])+' ದೃಷ್ಟಿಕೋನ — ಮೂಲ ವರ್ಗೀಕೃತ UTM ರಾಸ್ಟರ್‌ನಿಂದ ರಚಿಸಲಾಗಿದೆ.'],
    [/^(.+) classified suitability raster$/u,m=>translate(m[1])+' ವರ್ಗೀಕೃತ ಸೂಕ್ತತೆಯ ರಾಸ್ಟರ್'],
    [/^(.+) · Original Stage 1 group study, 2024\. Select a theme or open the sheet at full size\.$/u,m=>translate(m[1])+' · 2024ರ ಮೂಲ ಹಂತ 1ರ ಗುಂಪು ಅಧ್ಯಯನ. ವಿಷಯ ಆಯ್ಕೆಮಾಡಿ ಅಥವಾ ಹಾಳೆಯನ್ನು ಪೂರ್ಣ ಗಾತ್ರದಲ್ಲಿ ತೆರೆಯಿರಿ.'],
    [/^(.+) · Original FEP-SENSE advisory map\. Click to open full-size\.$/u,m=>translate(m[1])+' · ಮೂಲ FEP-SENSE ಸಲಹಾ ನಕ್ಷೆ. ಪೂರ್ಣ ಗಾತ್ರದಲ್ಲಿ ತೆರೆಯಲು ಒತ್ತಿ.']
  ];
  function translate(raw) {
    if(language==='en' || !raw || typeof raw!=='string') return raw;
    const k=normalize(raw);
    if(!k) return raw;
    let v=has(k)?dictionary[k]:undefined;
    if(v===undefined) {
      for(const [re,f] of (language==='kn'?rulesKN:rulesNL)) {const m=re.exec(k);if(m){v=f(m);break}}
    }
    if(v===undefined&&k.includes(' · ')){
      const parts=k.split(' · '), translated=parts.map(x=>has(x)?dictionary[x]:x);
      if(parts.some((x,i)=>x!==translated[i]))v=translated.join(' · ');
    }
    return v===undefined ? raw : raw.match(/^\s*/u)[0]+v+raw.match(/\s*$/u)[0];
  }
  function textNode(n) {
    const parent=n.parentElement;
    if(!parent||parent.closest(ignore))return;
    const old=originals.get(n);
    const start=old&&n.data===old.rendered?old.original:n.data;
    const next=translate(start);
    originals.set(n,{original:start,rendered:next});
    if(n.data!==next)n.data=next;
  }
  function attrNode(e){
    if(e.closest(ignore))return;
    let map=originalAttrs.get(e);if(!map){map=new Map();originalAttrs.set(e,map)}
    for(const attr of ['alt','title','aria-label','placeholder']){
      if(!e.hasAttribute(attr))continue;
      const cur=e.getAttribute(attr),prior=map.get(attr),original=prior&&cur===prior.rendered?prior.original:cur;
      const rendered=translate(original);map.set(attr,{original,rendered});
      if(cur!==rendered)e.setAttribute(attr,rendered);
    }
  }
  function apply(root){
    if(!root)return;
    if(root.nodeType===3){textNode(root);return;}
    if(root.nodeType!==1&&root.nodeType!==9&&root.nodeType!==11)return;
    if(root.nodeType===1&&root.closest(ignore))return;
    if(root.nodeType===1)attrNode(root);
    for(const e of root.querySelectorAll('[alt],[title],[aria-label],[placeholder]'))attrNode(e);
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
    while(walker.nextNode())textNode(walker.currentNode);
  }
  function startObserver(){
    observer=new MutationObserver(changes=>{
      for(const change of changes){
        if(change.type==='characterData')textNode(change.target);
        else if(change.type==='attributes')attrNode(change.target);
        else for(const n of change.addedNodes)apply(n);
      }
    });
    observer.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['alt','title','aria-label','placeholder']});
  }
  function makeControls(){
    const nav=document.querySelector('header nav');
    if(!nav)return;
    const box=document.createElement('label');
    box.className='locale-switch';
    box.setAttribute('data-original-language','');
    const select=document.createElement('select');selector=select;select.setAttribute('aria-label','Language / Taal / ಭಾಷೆ');
    for(const [value,name] of [['en','EN · English'],['nl','NL · Nederlands'],['kn','KN · ಕನ್ನಡ']]){
      const option=document.createElement('option');option.value=value;option.textContent=name;select.append(option);
    }
    box.append(select);nav.append(box);
    selector.addEventListener('change',()=>{safeSet(()=>localStorage,prefKey,selector.value);setLanguage(selector.value)});
    const footer=document.querySelector('main footer,footer');
    if(footer){notice=document.createElement('p');notice.className='locale-note';notice.setAttribute('data-original-language','');footer.append(notice)}
  }
  function updateNotice(){
    if(!notice)return;
    notice.replaceChildren();
    const label=language==='kn'?'ಭಾಷೆ: ದೇಶದ ಮಟ್ಟದ ಸ್ವಯಂಚಾಲಿತ ಪತ್ತೆಗಾಗಿ ':language==='nl'?'Taal: automatisch bepaald op landniveau via ':'Language: automatic country-level detection via ';
    notice.append(document.createTextNode(label));
    const a=document.createElement('a');a.href='https://country.is/';a.rel='noopener noreferrer';a.target='_blank';a.textContent='Country.is';notice.append(a);
    notice.append(document.createTextNode(language==='kn'?'. ನಿಖರವಾದ ಸ್ಥಳವನ್ನು ಸಂಗ್ರಹಿಸಲಾಗುವುದಿಲ್ಲ. ':language==='nl'?'. Er wordt geen precieze locatie opgeslagen. ':'. No precise location is stored. '));
    const reset=document.createElement('button');reset.type='button';reset.style.cssText='font:inherit;border:0;background:none;color:inherit;text-decoration:underline;padding:0';reset.textContent=language==='kn'?'ಸ್ವಯಂಚಾಲಿತ ಭಾಷೆ ಮರುಸ್ಥಾಪಿಸಿ':language==='nl'?'Automatische taal herstellen':'Reset automatic language';
    reset.onclick=()=>{try{localStorage.removeItem(prefKey);sessionStorage.removeItem(sessionKey)}catch{};chooseAuto()};
    notice.append(reset);
  }
  async function setLanguage(next){
    const id=++revision;
    if(!supported.includes(next))next='en';
    let d={};
    if(next!=='en'){
      try{const response=await fetch(new URL('i18n-'+next+'.json?v=2',base),{cache:'default',credentials:'same-origin'});if(!response.ok)throw Error('translation');d=await response.json();}
      catch{next='en';d={}}
    }
    if(id!==revision)return;
    language=next;dictionary=d;document.documentElement.lang=next;
    if(selector)selector.value=next;
    apply(document.documentElement);updateNotice();
  }
  async function chooseAuto(){
    const started=++revision;
    const cached=safeGet(()=>sessionStorage,sessionKey);
    if(cached&&/^[A-Z]{2}$/.test(cached)){setLanguage(cached==='NL'?'nl':'en');return}
    const abort=new AbortController();const timeout=setTimeout(()=>abort.abort(),1800);
    try{
      const answer=await fetch('https://api.country.is/',{signal:abort.signal,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'});
      if(!answer.ok)throw Error('country');
      const code=String((await answer.json()).country||'').toUpperCase();
      if(/^[A-Z]{2}$/.test(code))safeSet(()=>sessionStorage,sessionKey,code);
      if(started===revision)setLanguage(code==='NL'?'nl':'en');
    }catch{if(started===revision)setLanguage('en')}finally{clearTimeout(timeout)}
  }
  function init(){
    if(page==='keres-paper.html') {const copy=document.querySelector('.paper-copy');if(copy){copy.lang='en';copy.setAttribute('data-original-language','')}}
    makeControls();startObserver();updateNotice();
    if(supported.includes(pref))setLanguage(pref);else chooseAuto();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
