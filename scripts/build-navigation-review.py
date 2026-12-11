"""Separate local navigation review: preserve approved dist and archive."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit,unquote
from zipfile import ZipFile
import hashlib,shutil,re,json,html
root=Path(__file__).resolve().parents[1]
src=root/'dist'
out=root/'.navigation-review'
assert hashlib.sha256((root/'civitas_stitch_release.zip').read_bytes()).hexdigest()=='876d3f9ece99c46887412b6fdbb9e35d753c04f5553688e965618a329cd85f61'
class Scan(HTMLParser):
 def __init__(self):
  super().__init__();self.ids=set();self.links=[]
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if a.get('id'):self.ids.add(a['id'])
  if tag=='a' and a.get('href'):self.links.append(a['href'])
def scan(s):
 p=Scan();p.feed(s);return p
pages={p.name:p.read_text() for p in src.glob('*.html')}
assert len(pages)==22
parsed={name:scan(s) for name,s in pages.items()}
issues=[]
# Cross-page redirect only if the exact fragment exists on the relevant client overview.
client_family={'client.html','budget.html','documents.html','security.html'}
for name,s in pages.items():
 def repair(m):
  href=html.unescape(m.group(2));u=urlsplit(href)
  if u.scheme or u.netloc or not u.fragment:return m.group(0)
  target=u.path or name;fragment=unquote(u.fragment)
  if target in parsed and fragment in parsed[target].ids:return m.group(0)
  if name in client_family and not u.path and fragment in parsed['client.html'].ids:
   new='client.html#'+fragment
   issues.append({'page':name,'original':href,'replacement':new,'status':'resolved-existing-section'})
   return m.group(1)+new+m.group(3)
  # Missing features are explicitly unavailable, never mapped to unrelated sections.
  issues.append({'page':name,'original':href,'status':'unavailable-missing-section'})
  return m.group(1)+'#navigation-unavailable'+m.group(3)+' data-navigation-unavailable="'+html.escape(fragment,quote=True)+'"'
 # Only href on anchor tags, preserve the rest of the original markup.
 s=re.sub(r'(<a\b[^>]*?\bhref=")([^"]+)(")',repair,s,flags=re.I)
 if any(i['page']==name and i['status']=='unavailable-missing-section' for i in issues):
  assert '</body>' in s
  s=s.replace('</body>','<section id="navigation-unavailable" class="p-6 border border-light-outline-variant bg-light-surface" tabindex="-1"><h2>Section unavailable in this design review</h2><p>The requested module has no approved screen yet. No operation has been performed.</p><a href="screen-index.html" class="underline">Return to screen index</a></section></body>',1)
 pages[name]=s
final={name:scan(s) for name,s in pages.items()}
for name,p in final.items():
 for href in p.links:
  u=urlsplit(href)
  if u.scheme or u.netloc or not u.fragment:continue
  assert (u.path or name) in final and unquote(u.fragment) in final[u.path or name].ids,(name,href)
if out.exists():shutil.rmtree(out)
shutil.copytree(src,out)
for name,s in pages.items():(out/name).write_text(s)
(out/'navigation-audit.json').write_text(json.dumps(issues,indent=2)+'\n')
print('Navigation review:',json.dumps({'resolved':sum(i['status']=='resolved-existing-section' for i in issues),'unavailable':sum(i['status']=='unavailable-missing-section' for i in issues),'remaining_broken_fragments':0}))
print(json.dumps(issues))
