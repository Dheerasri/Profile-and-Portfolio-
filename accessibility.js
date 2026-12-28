/* Keyboard behavior shared across every static route. Native dialog provides
   modality/inert background; explicitly cycle focus for consistent Tab behavior. */
(()=>{
'use strict';
const focusables = dialog => [...dialog.querySelectorAll('a[href],button,input,select,textarea,summary,[tabindex]')]
 .filter(e=>!e.disabled&&e.tabIndex>=0&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'&&!e.closest('[inert]'));
document.addEventListener('keydown',e=>{
 const dialog=e.target.closest?.('dialog[open]');
 if(dialog&&e.key==='Tab'){
  const items=focusables(dialog);if(!items.length){e.preventDefault();return;}
  const first=items[0],last=items[items.length-1];
  if(e.shiftKey&&(document.activeElement===first||!dialog.contains(document.activeElement))){e.preventDefault();last.focus();}
  else if(!e.shiftKey&&(document.activeElement===last||!dialog.contains(document.activeElement))){e.preventDefault();first.focus();}
  return;
 }
 // Native modal Escape continues to dispatch cancel/close normally.
 if(e.key!=='Escape'||dialog)return;
 const archive=e.target.closest?.('details[open]');
 if(archive){archive.open=false;archive.querySelector('summary')?.focus();e.preventDefault();return;}
 const nav=e.target.closest?.('nav')||document.querySelector('header nav');
 const menu=nav?.querySelector('.menu[aria-expanded=true]');
 const links=nav?.querySelector('.links.open');
 if(menu&&links&&menu.getClientRects().length){links.classList.remove('open');menu.setAttribute('aria-expanded','false');menu.focus();e.preventDefault();}
});
document.addEventListener('click',e=>{
 const link=e.target.closest?.('header nav .links a');
 if(!link)return;
 const nav=link.closest('nav'),menu=nav.querySelector('.menu'),links=nav.querySelector('.links');
 if(menu&&links?.classList.contains('open')&&menu.getClientRects().length){
  links.classList.remove('open');menu.setAttribute('aria-expanded','false');
  if(link.getAttribute('href')?.startsWith('#')){
   const target=document.getElementById(link.getAttribute('href').slice(1));
   if(target){target.setAttribute('tabindex','-1');requestAnimationFrame(()=>target.focus({preventScroll:true}));}
  }
 }
});
// Image dimensions for dynamically replaced maps and charts, using verified
// local asset metadata; original external archive images are not fabricated.
let manifest;
const dimensions=()=>manifest??=(async()=>{
 const node=document.getElementById('portfolio-image-dimensions');
 if(node)return JSON.parse(node.textContent);
 const result=await fetch(new URL('data/image-dimensions.json',document.baseURI));
 return result.ok?result.json():{};
})().catch(()=>({}));
async function sizeImage(img){
 if(!img.hasAttribute('src')||img.closest('dialog'))return;
 const src=img.getAttribute('src');if(!src?.startsWith('assets/'))return;
 const [w,h]=(await dimensions())[src]||[];
 if(img.getAttribute('src')===src&&w&&h){img.width=w;img.height=h;}
 if(!img.hasAttribute('loading'))img.loading='lazy';
}
function observe(node){
 if(node.nodeType!==1)return;
 if(node.matches('img'))sizeImage(node);
 else node.querySelectorAll('img').forEach(sizeImage);
}
const observer=new MutationObserver(records=>records.forEach(r=>{
 if(r.type==='attributes'&&r.target.matches('img'))sizeImage(r.target);
 else r.addedNodes.forEach(observe);
}));
observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['src']});
document.querySelectorAll('main img:not([width]),main img:not([height])').forEach(sizeImage);
})();
