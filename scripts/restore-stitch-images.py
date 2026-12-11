"""Retrieve original Stitch photographs into an explicit local asset directory.
Run separately from deployment. Fail without changing existing files if any original is unavailable.
"""
import re, json, hashlib, io, tempfile, shutil
from pathlib import Path
from zipfile import ZipFile
from urllib.request import build_opener, HTTPRedirectHandler, Request
from urllib.parse import urlsplit
from PIL import Image, ImageOps

ROOT=Path(__file__).resolve().parents[1]
ARCHIVE=ROOT/"civitas_stitch_release.zip"
TARGET=ROOT/"stitch-images"
class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):
        raise ValueError("Unexpected image redirect")
opener=build_opener(NoRedirect())
urls=set()
with ZipFile(ARCHIVE) as z:
    for name in z.namelist():
        if name.startswith("pages/") and name.endswith(".html"):
            urls.update(re.findall(r'https://lh3\.googleusercontent\.com/aida/[A-Za-z0-9_-]+',z.read(name).decode()))
assert len(urls)==6, "Unexpected original image inventory"
with tempfile.TemporaryDirectory(dir=ROOT) as temp:
    folder=Path(temp)
    manifest={}
    for url in sorted(urls):
        parsed=urlsplit(url)
        assert parsed.scheme=="https" and parsed.netloc=="lh3.googleusercontent.com"
        with opener.open(Request(url,headers={"User-Agent":"Mozilla/5.0","Accept":"image/*"}),timeout=30) as response:
            if not response.headers.get_content_type().startswith("image/"):
                raise ValueError("Original host did not return an image")
            data=response.read(20_000_001)
        assert len(data)<=20_000_000
        with Image.open(io.BytesIO(data)) as original:
            assert original.width*original.height<=40_000_000
            image=ImageOps.exif_transpose(original).convert("RGB")
            assert image.width>=300 and image.height>=200
            image.thumbnail((1920,1920),Image.Resampling.LANCZOS)
            name=hashlib.sha256(url.encode()).hexdigest()[:20]+".webp"
            image.save(folder/name,"WEBP",quality=90,method=6)
        manifest[url]={"file":name,"sha256":hashlib.sha256((folder/name).read_bytes()).hexdigest()}
    (folder/"manifest.json").write_text(json.dumps(manifest,indent=2)+"\n")
    if TARGET.exists():
        raise FileExistsError("Existing image assets preserved; review before replacing")
    shutil.copytree(folder,TARGET)
print("Six originals retrieved and optimized. Review visual fidelity and rights before committing.")
