"""Bounded original-asset availability probe; no downloads retained and no URLs in logs."""
from pathlib import Path
from zipfile import ZipFile
from urllib.request import build_opener,HTTPRedirectHandler,Request
from urllib.error import HTTPError,URLError
from concurrent.futures import ThreadPoolExecutor
import re,hashlib,json
from urllib.parse import urlsplit,urljoin
root=Path(__file__).resolve().parents[1]
archive=root/'civitas_stitch_release.zip'
assert hashlib.sha256(archive.read_bytes()).hexdigest()=='876d3f9ece99c46887412b6fdbb9e35d753c04f5553688e965618a329cd85f61'
with ZipFile(archive) as z:
 urls=sorted(set(u for n in z.namelist() if n.startswith('pages/') and n.endswith('.html') for u in re.findall(r'https://lh3\.googleusercontent\.com/aida/[A-Za-z0-9_-]+',z.read(n).decode())))
assert len(urls)==6
class SafeImageRedirect(HTTPRedirectHandler):
 max_redirections=3
 max_repeats=1
 def redirect_request(self,req,fp,code,msg,headers,newurl):
  u=urlsplit(newurl)
  if u.scheme!='https' or u.username or u.password or u.port not in (None,443) or not (u.hostname=='lh3.google.com' or re.fullmatch(r'lh[0-9]+\.googleusercontent\.com',u.hostname or '')):
   return None
  return super().redirect_request(req,fp,code,msg,headers,newurl)
def probe(url):
 key=hashlib.sha256(url.encode()).hexdigest()[:20]
 try:
  with build_opener(SafeImageRedirect()).open(Request(url,headers={'Accept':'image/*','Range':'bytes=0-63','User-Agent':'Mozilla/5.0'}),timeout=8) as r:
   sample=r.read(64);kind=r.headers.get_content_type()
   return {'asset':key,'status':r.status,'image_response':kind.startswith('image/') and bool(sample),'type':kind}
 except HTTPError as e:
  target=urlsplit(urljoin(url,e.headers.get('Location','')))
  host=target.hostname or ''
  return {'asset':key,'status':e.code,'image_response':False,'redirect_host':host if re.fullmatch(r'[a-zA-Z0-9.-]{1,253}',host) else 'unknown'}
 except (URLError,TimeoutError,OSError) as e:return {'asset':key,'status':'network-unavailable','image_response':False}
with ThreadPoolExecutor(max_workers=6) as pool:results=list(pool.map(probe,urls))
print('Original image availability:',json.dumps(results))
