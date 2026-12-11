"""Inventory exact approved markup without changing the archive or release."""
from html.parser import HTMLParser
from zipfile import ZipFile
from pathlib import Path
import hashlib,json
root=Path(__file__).resolve().parents[1]
archive=root/'civitas_stitch_release.zip'
assert hashlib.sha256(archive.read_bytes()).hexdigest()=='876d3f9ece99c46887412b6fdbb9e35d753c04f5553688e965618a329cd85f61'
class Inventory(HTMLParser):
 def __init__(self):
  super().__init__();self.controls=[];self.current=None
 def handle_starttag(self,tag,attrs):
  if tag in ('button','a','input','select','textarea'):
   a=dict(attrs)
   item={'tag':tag,'line':self.getpos()[0],'attrs':{k:v for k,v in a.items() if k in ('id','name','type','href','disabled','readonly','aria-label','placeholder')},'text':''}
   self.controls.append(item)
   if tag in ('button','a','select','textarea'):self.current=item
 def handle_data(self,data):
  if self.current is not None:self.current['text']+=' '+data.strip()
 def handle_endtag(self,tag):
  if self.current is not None and tag==self.current['tag']:self.current=None
with ZipFile(archive) as z:
 for name in sorted(z.namelist()):
  if name.startswith('pages/') and name.endswith('.html'):
   p=Inventory();p.feed(z.read(name).decode())
   for c in p.controls:c['text']=' '.join(c['text'].split())[:160]
   print(json.dumps({'page':name,'controls':p.controls},ensure_ascii=False))
