/* Site-wide theme: no account data; persisted only in this browser. */
(function(){
'use strict';
const root=document.documentElement,key='dbv-theme-v1';
let current='light',button;
try{const saved=localStorage.getItem(key);if(saved==='dark'||saved==='light')current=saved;}catch{}
root.dataset.theme=current;
function updateButton(){if(!button)return;const lang=root.lang, dark=current==='dark';const labels=lang==='nl'?['Donkere modus','Lichte modus']:lang==='kn'?['ಡಾರ್ಕ್ ಮೋಡ್','ಲೈಟ್ ಮೋಡ್']:['Dark mode','Light mode'];const text=labels[dark?1:0];button.setAttribute('aria-label',text);button.title=text;button.setAttribute('aria-pressed',String(dark));button.querySelector('.theme-icon').textContent=dark?'☀':'☾';}
function apply(next,persist){current=next;root.dataset.theme=next;if(persist){try{localStorage.setItem(key,next)}catch{}}updateButton();document.dispatchEvent(new CustomEvent('portfolio-themechange',{detail:{theme:next}}));}
function init(){const nav=document.querySelector('header nav');if(!nav||nav.querySelector('.theme-switch'))return;button=document.createElement('button');button.type='button';button.className='theme-switch';button.dataset.originalLanguage='';const icon=document.createElement('span');icon.className='theme-icon';icon.setAttribute('aria-hidden','true');button.append(icon);nav.append(button);updateButton();button.addEventListener('click',()=>apply(current==='dark'?'light':'dark',true));new MutationObserver(updateButton).observe(root,{attributes:true,attributeFilter:['lang']});window.addEventListener('storage',e=>{if(e.key===key&&(e.newValue==='light'||e.newValue==='dark'))apply(e.newValue,false)});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
