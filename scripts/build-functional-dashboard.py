"""Derive a local-only dashboard from the verified release build, never alter dist."""
from pathlib import Path
import hashlib,re,shutil
from zipfile import ZipFile
root=Path(__file__).resolve().parents[1]
archive=root/'civitas_stitch_release.zip'
assert hashlib.sha256(archive.read_bytes()).hexdigest()=='876d3f9ece99c46887412b6fdbb9e35d753c04f5553688e965618a329cd85f61'
with ZipFile(archive) as z:
 html=z.read('pages/control.html').decode()
 for name in ['control.html','assets/style-5b11b19fb3afeb33.css','assets/control.js','assets/preview-controls.js']:
  src='pages/'+name if name=='control.html' else name
  assert (root/'dist'/name).read_bytes()==z.read(src),name+' differs from approved archive'
out=root/'.functional-dashboard'
out.mkdir(exist_ok=True)
(out/'assets').mkdir(exist_ok=True)
def replace(old,new):
 global html
 assert html.count(old)==1,old
 html=html.replace(old,new,1)
replace("connect-src 'none'","connect-src 'self'")
replace('</head>','<link rel="stylesheet" href="assets/local-responsive.css"><script src="assets/dashboard-local.js" defer></script></head>')
replace('All client records, financial totals, and audit entries below are synthetic demonstration data. Live data writes are disabled pending compliance approval.','Local synthetic records only. No real authentication, financial activity or professional verification. <label for="local-token">Local access token</label> <input id="local-token" type="password" autocomplete="off" class="border rounded p-2"> <button id="dashboard-load" type="button" class="border rounded p-2">Connect / refresh</button> <a href="/" class="underline">Create test records</a> <span id="dashboard-status" role="status" aria-live="polite">Not connected</span>')
for label,metric in [('Active Demo Cases','cases'),('Legal Review Queue','legal'),('Verified Sources','sources'),('Partner Applications','partners')]:
 pattern=r'('+re.escape(label)+r'</span>\s*<span)([^>]*>)[^<]*(</span>)'
 html,count=re.subn(pattern,lambda m:m[1]+' id="metric-'+metric+'"'+m[2]+'—'+m[3],html,count=1)
 assert count==1,label
replace('Across 4 LATAM jurisdictions','Active synthetic cases')
replace('In credential due diligence','Pending synthetic partner reviews')
replace('Country briefs awaiting sign-off','Legal review data not connected')
replace('Primary government portals','Source verification data not connected')
replace('Recent household files &amp; independent counsel handoffs','Synthetic case records; no real household or counsel data')
replace('Q4 2026','<span id="report-asof">Not connected</span>')
replace('Julien Delacroix','Local test operator')
replace('Managing Coordinator','Synthetic development')
# Remove fictional case rows; retain exact table and layout.
html,count=re.subn(r'(<tbody[^>]*>).*?(</tbody>)',r'\1<tr><td colspan="5" class="py-3.5 px-gutter-lg">Connect to load synthetic cases.</td></tr>\2',html,count=1,flags=re.S)
assert count==1
replace('<tbody class="divide-y','<tbody id="dashboard-cases" class="divide-y')
replace('>Household</th>','>Synthetic client</th>')
replace('>Counsel Status</th>','>Checklist progress</th>')
# Mark unconnected research and legal figures clearly without implying official verification.
replace('Country Intelligence Status','Country Intelligence Status (not connected)')
html=re.sub(r'>(Verified|UMA Review)</span>','>Not connected</span>',html)
replace('Recent Compliance Logs','Recent Synthetic Activity')
pattern=r'(<h2[^>]*>Recent Synthetic Activity</h2>\s*)<div class="flex flex-col gap-gutter-sm font-body text-body-sm text-light-on-surface-variant">.*?</div>\s*</div>\s*</section>'
html,count=re.subn(pattern,r'\1<div id="dashboard-activity" class="flex flex-col gap-gutter-sm font-body text-body-sm text-light-on-surface-variant">Connect to load activity.</div></section>',html,count=1,flags=re.S)
assert count==1
# Replace unsupported navigation placeholders with a clear local status; preserve sidebar layout.
for anchor in ['sources','finance','staff','settings']:
 replace('href="#'+anchor+'"','href="#dashboard-status" data-local-unavailable="'+anchor+'"')
# Bind staff case navigation to an explicit staff-only work area, not the client portal.
for anchor in ['clients','cases']:
 replace('href="#'+anchor+'"','href="#local-case-management"')
replace('Create test records</a>','Developer harness</a> <a href="#local-case-management" class="underline">Manage synthetic cases</a>')
# Extend local dashboard only; retain original visual structure and approved archive.
panel=(root/'functional-dev/cases-panel.html').read_text()+(root/'functional-dev/partners-panel.html').read_text()
# Staff-only shortcuts to actual implemented controls. Never grant client-portal access.
shortcuts='<nav id="local-workflow-navigation" aria-label="Synthetic staff workflows" class="p-3 flex flex-wrap gap-3"><a class="underline" href="#local-case-management">Clients and cases</a><a class="underline" href="#case-destination">Destination selection</a><a class="underline" href="#case-next-status">Case lifecycle</a><a class="underline" href="#local-case-timeline">Case timeline</a><a class="underline" href="#local-work-management">Preparation checklist</a><a class="underline" href="#task-rows">Case tasks</a><a class="underline" href="#local-partner-management">Professional directory</a><a class="underline" href="#partner-checks">Credential review</a><a class="underline" href="#partner-links">Case associations</a></nav>'
panel=shortcuts+panel
replace('</body>',panel+'<script src="assets/cases-local.js" defer></script><script src="assets/partners-local.js" defer></script></body>')
# Route partner and compliance navigation to synthetic staff controls.
html=html.replace('href="partners.html"','href="#local-partner-management"').replace('href="compliance.html"','href="#local-partner-management"')
# Existing non-dashboard pages are not served in this isolated mode.
html=re.sub(r'href="(intelligence|partners|services|compliance|index)\.html"',r'href="#dashboard-status" data-local-unavailable="\1"',html)
# Remove the unconnected legal review count badge.
replace('text-on-champagne-gold tabular-nums">3</span>','text-on-champagne-gold tabular-nums">—</span>')
(out/'control.html').write_text(html)
for name in ['assets/style-5b11b19fb3afeb33.css','assets/tailwind.css','assets/control.js','assets/preview-controls.js']:
 shutil.copyfile(root/'dist'/name,out/name)
shutil.copyfile(root/'functional-dev/dashboard-local.js',out/'assets/dashboard-local.js')
shutil.copyfile(root/'functional-dev/cases-local.js',out/'assets/cases-local.js')
shutil.copyfile(root/'functional-dev/partners-local.js',out/'assets/partners-local.js')
shutil.copyfile(root/'functional-dev/local-responsive.css',out/'assets/local-responsive.css')
from html.parser import HTMLParser
class WorkflowLinks(HTMLParser):
 def __init__(self):
  super().__init__();self.ids=set();self.links=[];self.in_nav=False
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if a.get('id'):self.ids.add(a['id'])
  if tag=='nav' and a.get('id')=='local-workflow-navigation':self.in_nav=True
  if self.in_nav and tag=='a':self.links.append(a.get('href',''))
 def handle_endtag(self,tag):
  if tag=='nav':self.in_nav=False
check=WorkflowLinks();check.feed(html)
assert len(check.links)==9 and all(h.startswith('#') and h[1:] in check.ids for h in check.links),check.links
print('Local dashboard, case and partner management prepared; approved dist unchanged')

shutil.copyfile(root/'functional-dev/client-local.html',out/'client-local.html')
shutil.copyfile(root/'functional-dev/client-local.js',out/'assets/client-local.js')
shutil.copyfile(root/'functional-dev/client-i18n.js',out/'assets/client-i18n.js')

# Derive a client view using the actual approved shell, not the staff shell.
# Replace the original fictional main content with the verified read-only panel.
from html.parser import HTMLParser
with ZipFile(archive) as z:
 client=z.read('pages/client.html').decode()
 assert (root/'dist/client.html').read_text()==client
class ClientMain(HTMLParser):
 def __init__(self,source):
  super().__init__();self.source=source;self.lines=source.splitlines(keepends=True);self.offsets=[0]
  for line in self.lines:self.offsets.append(self.offsets[-1]+len(line))
  self.start=None;self.end=None;self.depth=0
 def source_offset(self):
  l,c=self.getpos();return self.offsets[l-1]+c
 def handle_starttag(self,tag,attrs):
  if tag=='main':
   assert self.start is None
   self.start=self.source_offset()+len(self.get_starttag_text());self.depth+=1
 def handle_endtag(self,tag):
  if tag=='main':
   assert self.depth==1;self.end=self.source_offset();self.depth-=1
parser=ClientMain(client);parser.feed(client)
assert parser.start is not None and parser.end is not None
harness=(root/'functional-dev/client-local.html').read_text()
panel=harness.split('<main>',1)[1].split('</main>',1)[0]
client=client[:parser.start]+ '<div id="client-stitch-content" class="p-3 space-y-4">'+panel+'</div>'+client[parser.end:]
assert client.count("connect-src 'none'")==1
client=client.replace("connect-src 'none'","connect-src 'self'")
# Use only the shared approved CSS and the explicit local client script. Original page
# scripts manipulate removed sample elements; they are not executed in this derivative.
client=re.sub(r'<script\b[^>]*>.*?</script\s*>','',client,flags=re.S|re.I)
client=client.replace('</head>','<link rel="stylesheet" href="assets/client-stitch-local.css"><script src="assets/client-i18n.js" defer></script><script src="assets/client-local.js" defer></script><script src="assets/client-shell-local.js" defer></script></head>',1)
targets={'#destination':'#client-destination','#journey':'#client-journey','#checklist':'#client-checklist','#timeline':'#client-timeline','#appointments':'#client-appointments','#messages':'#client-messages','budget.html':'#client-budget','#budget':'#client-budget','#settings':'#client-settings','documents.html':'#client-documents','#documents':'#client-documents'}
def client_link(m):
 old=m.group(2)
 if old in targets:return m.group(1)+targets[old]+m.group(3)
 if old in targets.values() or old in {'#client-stitch-content','#client-unavailable'}:return m.group(0)
 if old=='client.html':return m.group(1)+'#client-stitch-content'+m.group(3)
 return m.group(1)+'#client-unavailable'+m.group(3)+' data-client-unavailable="true"'
client=re.sub(r'(<a\b[^>]*?\bhref=")([^"]+)(")',client_link,client,flags=re.I)
# Bind the existing approved mobile menu control to a separate, in-flow navigation list.
menu_pattern=r'<button\b[^>]*\baria-label="Open navigation"[^>]*>'
def mobile_button(m):
 tag=m.group(0)
 assert not re.search(r'\bid=',tag)
 tag=re.sub(r'\sdisabled(?:="[^"]*")?', '',tag)
 return tag[:-1]+' id="client-menu-toggle" aria-controls="client-mobile-navigation" aria-expanded="false">'
client,count=re.subn(menu_pattern,mobile_button,client,count=1)
assert count==1,'Expected approved mobile menu button'
mobile_links=[('Overview','#client-stitch-content'),('Destination','#client-destination'),('Relocation journey','#client-journey'),('Preparation checklist','#client-checklist'),('Budget estimates','#client-budget'),('Case timeline','#client-timeline'),('Document requirements','#client-documents'),('Appointments','#client-appointments'),('Messages','#client-messages'),('Account preferences','#client-settings')]
mobile='<nav id="client-mobile-navigation" aria-label="Mobile workspace navigation" hidden tabindex="-1"><button id="client-menu-close" type="button">Close menu</button><ul>'+''.join('<li><a href="'+href+'">'+label+'</a></li>' for label,href in mobile_links)+'</ul></nav>'
client=client.replace('<div id="client-stitch-content"',mobile+'<div id="client-stitch-content"',1)
client=client.replace('</main>','<section id="client-unavailable" class="p-3"><h2>Unavailable in this synthetic workspace</h2><p>Security settings and file uploads are not connected. Display preferences and synthetic document requirements are separate.</p></section></main>',1)
# No fictional names or notification counters should be presented as real information.
# Shell remains explicitly a synthetic design review; no client or staff data in markup.
client=re.sub(r'aria-label="Notifications \(2 unread\)"','aria-label="Notifications unavailable"',client)
client=client.replace('<title>','<title>Local synthetic review — ',1)
for label,href in mobile_links:
 assert re.search(r'\bid="'+re.escape(href[1:])+r'"',client),href
(out/'client-stitch-local.html').write_text(client)
for name in ['client-stitch-local.css','client-shell-local.js']:
 shutil.copyfile(root/'functional-dev'/name,out/'assets'/name)
# Copy only approved original CSS referenced by this shell, with exact archive verification.
with ZipFile(archive) as z:
 for name in re.findall(r'href="(assets/[^"]+\.css)"',client):
  if name in ['assets/client-stitch-local.css','assets/tailwind.css']:continue
  assert name in z.namelist(),name
  assert (root/'dist'/name).read_bytes()==z.read(name),name
  shutil.copyfile(root/'dist'/name,out/name)
print('Derived local client Stitch shell prepared; approved dist unchanged')
