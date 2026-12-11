"""Build the owner-approved, synthetic-only Stitch preview from a pinned archive."""
import hashlib
import json
import re
import shutil
import stat
import subprocess
from html.parser import HTMLParser
from pathlib import Path, PurePosixPath
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
ARCHIVE = ROOT / "civitas_stitch_release.zip"
DIST = ROOT / "dist"
WORK = ROOT / ".stitch-build"
EXPECTED = "876d3f9ece99c46887412b6fdbb9e35d753c04f5553688e965618a329cd85f61"
PAGES = set("about brazil budget client compliance contact control costa-rica destinations documents index insights intelligence legal mexico partners screen-index security services sign-in uruguay workspace".split())
PAGES = {x + ".html" for x in PAGES}

class CheckPage(HTMLParser):
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        assert not any(k.startswith("on") for k in attrs), "Inline handler"
        assert tag not in {"iframe", "object", "embed", "base"}, "Unsafe tag"
        if tag == "script":
            src = attrs.get("src", "")
            assert re.fullmatch(r"assets/[a-z0-9-]+\.js", src), "Unapproved script"
            assert (DIST / src).is_file(), "Missing script"
        if tag in {"input", "select", "textarea"}:
            assert "disabled" in attrs or "readonly" in attrs, "Enabled input"
        if tag == "form":
            assert "data-netlify" not in attrs and "netlify" not in attrs, "Netlify form"
        if tag in {"a", "link"}:
            href = attrs.get("href", "")
            if re.fullmatch(r"[a-z0-9-]+\.html(?:#[^ ]*)?", href):
                assert href.split("#")[0] in PAGES, "Broken page navigation"
        if tag == "img":
            src = attrs.get("src", "")
            assert src.startswith(("https://lh3.googleusercontent.com/", "data:", "assets/")), "Unapproved image"

assert hashlib.sha256(ARCHIVE.read_bytes()).hexdigest() == EXPECTED, "Archive is not the approved version"
with ZipFile(ARCHIVE) as z:
    entries = z.infolist()
    assert len(entries) == len(set(i.filename for i in entries))
    assert sum(i.file_size for i in entries) < 2000000
    manifest = json.loads(z.read("manifest.json"))
    assert manifest["version"] == 1 and manifest["kind"] == "private-stitch-design-review"
    assert set(manifest["pages"]) == PAGES
    assert set(z.namelist()) == set(manifest["files"]) | {"manifest.json"}
    for i in entries:
        name = i.filename
        assert not i.is_dir() and not stat.S_ISLNK(i.external_attr >> 16)
        assert not PurePosixPath(name).is_absolute() and ".." not in PurePosixPath(name).parts
        if name != "manifest.json":
            assert hashlib.sha256(z.read(name)).hexdigest() == manifest["files"][name]
            assert name in {"input.css", "tailwind.config.cjs", "robots.txt"} or name in {"pages/" + p for p in PAGES} or re.fullmatch(r"assets/[a-z0-9-]+\.(js|css)", name)
    for folder in (DIST, WORK):
        if folder.exists():
            shutil.rmtree(folder)
        folder.mkdir()
    for name in manifest["files"]:
        if name.startswith("pages/"):
            dest = DIST / name[6:]
        elif name.startswith("assets/") or name == "robots.txt":
            dest = DIST / name
        else:
            dest = WORK / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(z.read(name))
for page in PAGES:
    html = (DIST / page).read_text(encoding="utf-8")
    # The two generated navigation indexes are not Stitch screens.
    if page in {"screen-index.html", "workspace.html"}:
        html = html.replace('<meta charset="utf-8">', '<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="form-action \'none\'; connect-src \'none\'; object-src \'none\'; base-uri \'none\'"><meta name="referrer" content="no-referrer">', 1)
        (DIST / page).write_text(html, encoding="utf-8")
    assert "noindex" in html and "form-action 'none'" in html and "connect-src 'none'" in html, page
    CheckPage().feed(html)
assert (DIST / "robots.txt").read_text().strip() == "User-agent: *\nDisallow: /"
for script in (DIST / "assets").glob("*.js"):
    subprocess.run(["node", "--check", str(script)], check=True)
subprocess.run([str(ROOT / "node_modules/.bin/tailwindcss"), "-c", str(WORK / "tailwind.config.cjs"), "-i", str(WORK / "input.css"), "-o", str(DIST / "assets/tailwind.css"), "--minify"], cwd=ROOT, check=True)
css = (DIST / "assets/tailwind.css").read_text()
assert len(css) > 10000 and ".bg-light-primary" in css
assert {p.name for p in DIST.glob("*.html")} == PAGES
assert not (DIST / "server").exists() and not (DIST / "database").exists()
print(f"Stitch preview verified: {len(PAGES)-2} approved screens, 2 navigation indexes, {len(css)} CSS characters; no backend files published.")
