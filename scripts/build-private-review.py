"""Publish visual review derivatives only. No local runtime, command API or credentials."""
from pathlib import Path
from html.parser import HTMLParser
import re,shutil
root=Path(__file__).resolve().parents[1]
dist=root/'dist'
derived=root/'.functional-dashboard'
# Preserve all original pages. Add two clearly marked, non-operational review pages.
class Review(HTMLParser):
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  assert not any(k.startswith('on') for k in a)
  assert tag not in {'form','iframe','object','embed','base'}
  if tag in {'input','select','textarea','button'}:assert 'disabled' in a
  if tag=='script':assert a.get('src') in {'assets/control.js','assets/preview-controls.js','assets/private-review.js'}
def freeze(s):
 s=s.replace("connect-src 'self'","connect-src 'none'")
 s=re.sub(r'<script\b[^>]*>.*?</script\s*>','',s,flags=re.S|re.I)
 s=re.sub(r'<(input|select|textarea|button)\b([^>]*)>',lambda m:'<'+m[1]+m[2]+('' if re.search(r'\bdisabled\b',m[2]) else ' disabled')+'>',s,flags=re.I)
 s=s.replace('Local access token','Unavailable in hosted review').replace('Synthetic client session token','Unavailable in hosted review')
 s=re.sub(r'<input\b[^>]*type="password"[^>]*>','<span>Not required for visual review</span>',s,flags=re.I)
 s=s.replace('href="/"','href="screen-index.html"')
 banner='<section class="p-3 border rounded" role="note"><h2>Private visual review — synthetic only</h2><p>Interactive local workflows passed browser tests. This hosted copy is read-only: no sign-in, API, database or live operations. Original images require an authenticated export.</p><a href="screen-index.html">All approved screens</a> · <a href="staff-review.html">Staff review</a> · <a href="customer-review.html">Customer review</a></section>'
 s=s.replace('</body>',banner+'</body>',1)
 s=s.replace('</head>','<script src="assets/private-review.js" defer></script></head>',1)
 assert "connect-src 'none'" in s
 Review().feed(s)
 return s
for src,name in [('control.html','staff-review.html'),('client-stitch-local.html','customer-review.html')]:
 s=freeze((derived/src).read_text())
 (dist/name).write_text(s)
for name in ['local-responsive.css','client-stitch-local.css']:
 shutil.copyfile(derived/'assets'/name,dist/'assets'/name)
shutil.copyfile(root/'functional-dev/private-review.js',dist/'assets/private-review.js')
for name in ['index.html','screen-index.html','workspace.html']:
 p=dist/name
 s=p.read_text()
 nav='<section class="p-3 border rounded"><h2>Latest development review</h2><p>Private visual review of new staff and customer workflows.</p><a href="staff-review.html">Staff dashboard review</a> · <a href="customer-review.html">Customer workspace review</a></section>'
 # HTML permits omitted closing body/html tags in the generated navigation indexes.
 # Insert before an explicit closing tag when present, otherwise append within the
 # implied body. Never silently omit the review navigation.
 if re.search(r'</body\s*>',s,re.I):
  s=re.sub(r'</body\s*>',lambda m:nav+m.group(0),s,count=1,flags=re.I)
 elif re.search(r'</html\s*>',s,re.I):
  s=re.sub(r'</html\s*>',lambda m:nav+m.group(0),s,count=1,flags=re.I)
 else:
  s+=nav
 assert s.count(nav)==1,name
 p.write_text(s)
assert not (dist/'server').exists() and not (dist/'database').exists()
assert not any(p.name in {'cases-local.js','partners-local.js','dashboard-local.js','client-local.js','client-shell-local.js','client-i18n.js'} for p in dist.rglob('*'))
print('Private review ready: two new read-only screens; no runtime or credentials published.')
