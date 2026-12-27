(() => {
'use strict';
const $=id=>document.getElementById(id);
const categories=['Architecture & design','Urban planning & spatial systems','GIS & remote sensing','Environment & climate','Economics & finance','History & geopolitics','Science & technology','Society & culture','Literature & fiction','Other'];
let published=[],draft=[],type='all',topic='all',status='all',loaded=false,progressChecks=new Map(),syncing=false;
const collator=new Intl.Collator(undefined,{sensitivity:'base',numeric:true});
const clean=v=>String(v??'').trim();
const original=(tag,content,className)=>el(tag,content,className,true);
function el(tag,content,className,keep){const e=document.createElement(tag);if(content!==undefined)e.textContent=content;if(className)e.className=className;if(keep)e.setAttribute('data-original-language','');return e;}
function safeURL(v){let raw=clean(v);if(/^10\.\d{4,9}\//.test(raw))raw='https://doi.org/'+raw;try{const u=new URL(raw);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password?u.href:''}catch{return ''}}
function normalise(row){
 if(!row||typeof row!=='object')return null;
 const title=clean(row.title).slice(0,500);if(!title)return null;
 const kind=clean(row.type).toLowerCase();const book=kind==='book';const reference=['reference','report','dataset','webpage','software','standard','document'].includes(kind);
 const authorList=row.authors??row.author??'';
 const authors=(Array.isArray(authorList)?authorList.map(a=>typeof a==='string'?a:(a.literal||[a.given,a.family].filter(Boolean).join(' '))).filter(Boolean).join(', '):clean(authorList)).slice(0,1000);
 const year=Number(row.year??row.issued?.['date-parts']?.[0]?.[0]??0);
 const category=categories.includes(row.category)?row.category:'Other';
 const k=row.keywords??row.keyword??row.tags??[];
 const keywords=(Array.isArray(k)?k.map(t=>clean(typeof t==='object'?t.tag:t)):clean(k).split(/[,;]+/)).filter(Boolean).slice(0,15).map(t=>t.slice(0,100));
 const url=safeURL(row.url??row.URL??row.DOI??row.doi??'');
 let readDate=clean(row.readDate);
 if(!/^\d{4}-\d{2}-\d{2}$/.test(readDate)||!Number.isFinite(Date.parse(readDate)))readDate='';
 let hash=2166136261;for(const c of title+'|'+year)hash=Math.imul(hash^c.charCodeAt(0),16777619);const id=/^[a-z0-9-]+$/.test(clean(row.id))?row.id:'reading-'+(hash>>>0).toString(36);
 return {id,type:reference?'reference':book?'book':'paper',origin:row.origin==='cited'?'cited':'supplied',read:row.read===true||Boolean(readDate),title,authors,year:Number.isInteger(year)&&year>0&&year<=2100?year:null,venue:clean(row.venue??row['container-title']??row.publisher).slice(0,300),category,keywords,url,readDate};
}
function matchKey(row){return row.title.replace(/[^\p{L}\p{N}]+/gu,' ').trim().toLowerCase()+'|'+(row.year||'')}
const isRead=r=>progressChecks.has(r.id)?progressChecks.get(r.id):r.read;
function updateStatuses(){const read=published.filter(isRead).length;$('status-all').textContent=published.length;$('status-read').textContent=read;$('status-unread').textContent=published.length-read;}
function updateTotals(){updateStatuses();for(const [id,count] of [['paper-total',published.filter(x=>x.type==='paper').length],['book-total',published.filter(x=>x.type==='book').length],['reference-total',published.filter(x=>x.type==='reference').length],['reference-count',published.filter(x=>x.type==='reference').length],['all-count',published.length],['paper-count',published.filter(x=>x.type==='paper').length],['book-count',published.filter(x=>x.type==='book').length]]) $(id).textContent=count;}
function renderTopics(){
 const choices=$('topics');choices.replaceChildren();
 const base=published.filter(r=>type==='all'||r.type===type);
 for(const c of ['all',...categories]){
  let b=el('button');b.type='button';b.dataset.topic=c;b.setAttribute('aria-pressed',String(topic===c));b.append(el('span',c==='all'?'All topics':c),el('span',String(c==='all'?base.length:base.filter(x=>x.category===c).length)));choices.append(b);
 }
}
function record(r){
 const a=el('article',undefined,'library-record');const meta=el('div',undefined,'record-type');meta.append(el('span',r.type==='paper'?'Research paper':r.type==='book'?'Book':'Report / resource'));if(r.year)meta.append(original('span',String(r.year)));meta.append(el('span',isRead(r)?'Finished':'Yet to explore',isRead(r)?'reading-state completed':'reading-state queued'));
 const main=el('div');main.append(original('h3',r.title,'record-title'));if(r.authors)main.append(original('p',r.authors));if(r.venue)main.append(original('p',r.venue));const tags=el('div',undefined,'record-tags');tags.append(el('span',r.category),el('span',r.origin==='cited'?'Cited in academic work':'Shared / consulted','reading-origin'));for(const k of r.keywords)tags.append(original('span',k));main.append(tags);
 if(r.readDate&&isRead(r)){const date=el('p');date.append(el('span','Read on'),document.createTextNode(' '),original('time',r.readDate));main.append(date);}
 a.append(meta,main);if(r.url){const link=el('a','Original source ↗','record-link');link.href=r.url;link.target='_blank';link.rel='noopener noreferrer';a.append(link);}return a;
}
function render(){
 if(!loaded)return;
 const query=clean($('library-search').value).toLowerCase().split(/\s+/).filter(Boolean);
 let rows=published.filter(r=>(type==='all'||r.type===type)&&(topic==='all'||r.category===topic)&&(status==='all'||(status==='read'?isRead(r):!isRead(r)))&&query.every(q=>[r.title,r.authors,r.category,[...$('topics').querySelectorAll('button')].find(x=>x.dataset.topic===r.category)?.firstElementChild?.textContent,r.venue,r.year,...r.keywords].join(' ').toLowerCase().includes(q)));
 const order=$('library-sort').value;rows.sort((a,b)=>order==='title'?collator.compare(a.title,b.title):order==='author'?collator.compare(a.authors||a.title,b.authors||b.title):order==='year'?(b.year||0)-(a.year||0)||collator.compare(a.title,b.title):Number(isRead(b))-Number(isRead(a))||collator.compare(b.readDate,a.readDate)||((b.year||0)-(a.year||0))||collator.compare(a.title,b.title));
 $('result-count').querySelector('strong').textContent=rows.length;
 const target=$('library-records');target.replaceChildren();
 if(!rows.length){let empty=el('div',undefined,'library-empty');empty.append(el('h3','No readings found'),el('p',published.length?'Try another collection, topic, status or search.':'Reading entries will appear here as the library grows.'));target.append(empty);}
 for(const r of rows)target.append(record(r));
}
async function syncProgress(){if(syncing||!loaded)return;syncing=true;$('refresh-progress').disabled=true;$('progress-info').textContent='Checking reading progress…';try{const response=await fetch('https://api.github.com/repos/Dheerasri/Profile-and-Portfolio-/issues/1',{headers:{Accept:'application/vnd.github+json'},cache:'no-cache',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000)});if(!response.ok)throw Error('progress');const data=await response.json();const checks=new Map();for(const m of String(data.body||'').matchAll(/^\s*- \[([ xX])\][^\n]*?<!--\s*library:([a-z0-9-]+)\s*-->\s*$/gm))checks.set(m[2],m[1].toLowerCase()==='x');if(!checks.size)throw Error('empty checklist');progressChecks=checks;updateStatuses();render();$('progress-info').textContent='Reading progress synced from GitHub.'}catch{$('progress-info').textContent='Showing saved progress; live progress is unavailable.'}finally{syncing=false;$('refresh-progress').disabled=false;}}
function setControls(){
 $('reading-status').addEventListener('click',e=>{const b=e.target.closest('button[data-status]');if(!b)return;status=b.dataset.status;for(const x of $('reading-status').querySelectorAll('button'))x.setAttribute('aria-pressed',String(x===b));render()});$('refresh-progress').addEventListener('click',syncProgress);
 $('collections').addEventListener('click',e=>{const b=e.target.closest('button[data-type]');if(!b)return;type=b.dataset.type;for(const x of $('collections').querySelectorAll('button'))x.setAttribute('aria-pressed',String(x===b));renderTopics();render()});
 $('topics').addEventListener('click',e=>{const b=e.target.closest('button[data-topic]');if(!b)return;topic=b.dataset.topic;for(const x of $('topics').querySelectorAll('button'))x.setAttribute('aria-pressed',String(x===b));render()});
 $('library-search').addEventListener('input',render);$('library-sort').addEventListener('change',render);
 $('clear-filters').addEventListener('click',()=>{$('library-search').value='';$('library-sort').value='recent';type='all';topic='all';status='all';for(const b of $('reading-status').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.status==='all'));for(const b of $('collections').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.type==='all'));renderTopics();render()});
 for(const c of categories){let o=el('option',c);o.value=c;$('entry-category').append(o);}
}
function draftStatus(msg){$('draft-status').textContent=msg;}
function showDraft(){const list=$('draft-records');list.replaceChildren();for(const [i,r] of draft.entries()){const row=el('div',undefined,'draft-row'),details=el('div');const select=el('select');select.setAttribute('aria-label','Topic');for(const c of categories){let opt=el('option',c);opt.value=c;select.append(opt)}select.value=r.category;select.addEventListener('change',()=>r.category=select.value);const remove=el('button','Remove');remove.type='button';remove.addEventListener('click',()=>{draft.splice(i,1);showDraft()});details.append(select,remove);row.append(original('span',r.title),details);list.append(row)}$('export-library').disabled=!draft.length||!loaded;$('clear-draft').disabled=!draft.length;}
function addRows(rows){let added=0;const keys=new Set([...published,...draft].map(matchKey));const urls=new Set([...published,...draft].map(r=>r.url).filter(Boolean));for(const raw of rows){const row=normalise(raw);if(!row||keys.has(matchKey(row))||(row.url&&urls.has(row.url)))continue;draft.push(row);keys.add(matchKey(row));if(row.url)urls.add(row.url);added++}showDraft();draftStatus(added?'Draft entries added. Review topics before exporting.':'No new entries added. Duplicate or invalid entries were skipped.');}
async function importFiles(files){if(!loaded){draftStatus('Wait for the published catalogue to load.');return}let rows=[],bad=false;for(const f of files){try{if(f.size>10000000)throw Error('size');let obj=JSON.parse(await f.text());let entries=Array.isArray(obj)?obj:obj.entries;if(!Array.isArray(entries))throw Error('format');rows.push(...entries); }catch{bad=true;}}if(rows.length)addRows(rows);if(bad)draftStatus('Some files could not be read. Use Zotero CSL JSON or library JSON.');else if(!rows.length)draftStatus('No citations found in these files.');}
function setDraft(){
 $('library-import').addEventListener('change',e=>{importFiles([...e.target.files]);e.target.value=''});
 const zone=document.querySelector('.library-drop');for(const name of ['dragenter','dragover'])zone.addEventListener(name,e=>{e.preventDefault();zone.classList.add('dragover')});zone.addEventListener('dragleave',()=>zone.classList.remove('dragover'));zone.addEventListener('drop',e=>{e.preventDefault();zone.classList.remove('dragover');importFiles([...e.dataTransfer.files])});
 $('library-add').addEventListener('submit',e=>{e.preventDefault();if(!loaded){draftStatus('Wait for the published catalogue to load.');return}let raw=Object.fromEntries(new FormData(e.target));if(raw.url&&!safeURL(raw.url)){draftStatus('Enter a valid DOI or HTTP(S) source URL.');return}let before=draft.length;addRows([raw]);if(draft.length>before)e.target.reset()});
 $('clear-draft').addEventListener('click',()=>{draft=[];showDraft();draftStatus('Draft cleared.');});
 $('export-library').addEventListener('click',()=>{if(!loaded||!draft.length)return;const blob=new Blob([JSON.stringify({version:1,entries:[...published.map(r=>({...r,read:isRead(r),readDate:isRead(r)?r.readDate:''})),...draft]},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=el('a');a.href=url;a.download='library-data.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);draftStatus('Catalogue exported. Send the JSON file for publication.');});
}
setControls();setDraft();renderTopics();
fetch('library-data.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('catalogue');return r.json()}).then(data=>{if(!Array.isArray(data.entries))throw Error('catalogue');published=data.entries.map(normalise).filter(Boolean);loaded=true;updateTotals();renderTopics();render();showDraft();syncProgress()}).catch(()=>{$('library-records').replaceChildren(el('p','The catalogue could not be loaded. Please refresh.'));});
})();