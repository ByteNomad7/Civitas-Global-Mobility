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
