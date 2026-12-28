#!/usr/bin/env python3
"""Build a static, GitHub Pages-compatible homepage from editable content JSON.
Run from any directory with Python 3; no dependencies or network required.
"""
from pathlib import Path
import argparse, html, json, re
ROOT=Path(__file__).resolve().parents[1]
def read(n):return json.loads((ROOT/'data'/f'{n}.json').read_text(encoding='utf-8'))
def esc(s):return html.escape(str(s),quote=True)
def js_json(obj):return json.dumps(obj,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c').replace('>','\\u003e').replace('&','\\u0026')
def valid_url(url):
 if re.match(r'^\s*(javascript|data|vbscript):',url,re.I):raise ValueError('Unsafe link: '+url)
 return esc(url)
def a(x,cls='textlink'):
 attrs=(f' class="{cls}"' if cls else '')+f' href="{valid_url(x["url"])}"'
 for name in ('target','rel','data-practice-filter','data-practice-view'):
  if x.get(name):attrs+=f' {name}="{esc(x[name])}"'
 return f'<a{attrs}>{esc(x["label"])}</a>'
def credentials(items, kind=None):
 out=[]
 for x in items:
  date=(f'<time datetime="{esc(x["dateTime"])}">{esc(x["date"])}</time>' if x.get('dateTime') else f'<span class="credential-date">{esc(x["date"])}</span>')
  notes=''.join(f'<small>{esc(n)}</small>' for n in x['notes'])
  kind_attr=f' data-kind="{esc(kind)}"' if kind else ''
  links=(f'<div style="display:flex;flex-direction:column;gap:8px">{"".join(a(link) for link in x["links"])}</div>' if x.get("links") else a(x["link"]) if x.get("link") else "")
  out.append(f'<div class="credential-item"{kind_attr}>{date}<div><strong>{esc(x["title"])}</strong>{notes}</div>{links}</div>')
 return ''.join(out)
def build():
 p=read('profile'); pro=read('projects'); dims=read('image-dimensions'); b=p['bio']
 ids=[x['id'] for x in pro]
 if len(ids)!=len(set(ids)):raise ValueError('Duplicate project IDs')
 for x in pro:
  for k in ('id','title','category','label','location','year','summary'):
   if not x.get(k):raise ValueError(f'Project {x.get("id","?")} lacks {k}')
  if not re.fullmatch(r'[a-z0-9-]+',x['id']):raise ValueError('Invalid project id')
  if x.get('image') and not (ROOT/x['image']).is_file() and x['image'] not in dims:raise ValueError(f'Add the image dimensions for {x["image"]}')
 for x in p['professionalWork']:
  if x['image']['src'] not in dims:raise ValueError('Missing image dimensions: '+x['image']['src'])
 def img(x):
  w,h=dims[x['src']]
  return f'<img src="{valid_url(x["src"])}" alt="{esc(x["alt"])}" width="{w}" height="{h}" loading="lazy" decoding="async">'
 practice=''.join(f'<article><div class="practice-kicker">{esc(x["area"])}</div><h3>{esc(x["title"])}</h3><p>{esc(x["description"])}</p>{a(x["link"])}</article>' for x in p['practice'])
 timeline=''.join(f'<div class="timelineitem"><span>{esc(x["date"])}</span><div><strong>{a({"url":x["url"],"label":x["title"]},None) if x.get("url") else esc(x["title"])}</strong><small>{esc(x["institution"])}</small></div></div>' for x in p['experience'])
 collab=''.join(f'<article><h3>{esc(x["title"])}</h3><p>{esc(x["description"])}</p>{a(x["link"])}</article>' for x in p['collaborators'])
 work=''.join(f'<article class="project"><a href="{valid_url(x["url"])}" style="display:block;width:100%">{img(x["image"])}</a><div class="meta">{esc(x["meta"])}</div><h3>{a({"url":x["url"],"label":x["title"]},None)}</h3><p>{esc(x["description"])}</p><div style="display:flex;flex-wrap:wrap;gap:12px 20px;margin-top:auto">{"".join(a(l) for l in x["links"])}</div></article>' for x in p['professionalWork'])
 initiatives=''.join(f'<div class="aboutgrid"><div><h3 style="font-size:clamp(28px,4vw,48px);margin-bottom:14px">{esc(x["title"])}</h3><div class="meta">{esc(x["meta"])}</div></div><div><p>{esc(x["description"])}</p><div style="display:flex;flex-wrap:wrap;gap:14px 26px;margin-top:22px">{"".join(a(l) for l in x["links"])}</div></div></div>' for x in p['initiatives'])
 values={'NAME':esc(p['name']),'GREETING':esc(b['greeting']),'HEADLINE':'<br>'.join(esc(x) for x in b['headline']),'DISCIPLINE':esc(b['discipline']),'INTRO':esc(b['intro']),'LOCATIONS':esc(' / '.join(b['locations'])),'ABOUT':''.join(f'<p>{esc(x)}</p>' for x in b['about']),'SKILLS':''.join(f'<div>{esc(x)}</div>' for x in p['skills']),'PRACTICE':practice,'EXPERIENCE':timeline,'EDUCATION':credentials(p['education']),'REGISTRATION':credentials([p['registration']]),'COURSES':credentials(p['courses']),'COURSE_SOURCE':a(p['courseSource'],None),'COURSE_EXERCISES':('<h4>Guided course exercises</h4>'+credentials(p.get('courseExercises',[]),'course-exercise') if p.get('courseExercises') else ''),'COLLABORATORS':collab,'PROFESSIONAL_WORK':work,'INITIATIVES':initiatives,'SOCIAL_LINKS':''.join(a(x) for x in p['socialLinks']),'PROJECTS_JSON':js_json(pro),'DIMENSIONS_JSON':js_json(dims)}
 template=(ROOT/'templates/index.tmpl').read_text(encoding='utf-8')
 return re.sub(r'\{\{([A-Z_]+)\}\}',lambda m:values[m[1]],template)
if __name__=='__main__':
 parser=argparse.ArgumentParser();parser.add_argument('--check',action='store_true');args=parser.parse_args()
 result=build();dest=ROOT/'index.html'
 if args.check:
  if not dest.exists() or dest.read_text(encoding='utf-8')!=result:raise SystemExit('index.html is stale. Run python3 scripts/build_content.py.')
  print('Generated homepage matches content.')
 else:
  dest.write_text(result,encoding='utf-8');print('Generated index.html.')
