"""Check required anchors, paths, design features and preserved career statuses."""
from html.parser import HTMLParser
from pathlib import Path
import hashlib
root=Path(__file__).resolve().parents[1]/'public'
s=(root/'index.html').read_text(encoding='utf-8')
class H(HTMLParser):
    def __init__(self):
        super().__init__();self.ids=[];self.anchors=[];self.paths=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if 'id' in a:self.ids.append(a['id'])
        if tag=='a' and a.get('href','').startswith('#'):self.anchors.append(a['href'][1:])
        for k in ('src','href'):
            if a.get(k,'').startswith('/') and not a[k].startswith('//'):self.paths.append(a[k][1:])
h=H();h.feed(s)
assert len(h.ids)==len(set(h.ids))
assert all(v in h.ids for v in h.anchors)
assert all((root/v).is_file() for v in h.paths)
assert 'ai-core' in h.ids and 'core-canvas' in h.ids
assert 'depth-canvas' in h.ids and 'background-motion' in h.ids
assert 'assets/moving-core.js' in h.paths and 'assets/moving-core.css' in h.paths
assert all(v in h.ids for v in ['moving-core','core-orb','workflow-example','command-dialog','inquiry-dialog'])
assert s.count('data-core-dock=')==6
assert 'Sample data' in s and 'Nothing is submitted automatically' in s
css=(root/'assets/portfolio.css').read_text(encoding='utf-8')
assert '.depth-background{position:fixed;' in css and '.depth-background canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}' in css
assert s.count('data-core-module=')==4 and s.count('class="service tilt-card"')==4
assert s.count('Previously deployed · Not live')==2 and 'Prototype · In progress' in s
assert s.count('class="about-portrait tilt-card"')==1
# The About picture: responsive stills without scripts; the share picture stays.
assert all((root/f'assets/{n}-{w}.webp').is_file() for n in ('about','about-open') for w in (480,800,1120))
assert 'src="/assets/about-800.webp"' in s and (root/'assets/portrait.webp').is_file()
assert 'subject=Project%20inquiry' in s
assert s.count('class="project project-small tilt-card"')==3
assert all(v in h.ids for v in ['storefront-image','storefront-image-open','storefront-image-dialog','storefront-image-close'])
assert s.count('class="project featured tilt-card"')==1
assert 'Original project infographic · Illustrative features and interface, not a live product' in s
assert hashlib.sha256((root/'images/saas-infographic.png').read_bytes()).hexdigest()=='d655c695ba8fd9c1b356b67580e4bac0af909d15eb8aa5cbb1d3c0ef27e85fac'
assert hashlib.sha256((root/'resume.pdf').read_bytes()).hexdigest()=='992b818107f5c19624ae38fe09ff29683f4c725971fd0c005b295dd8ee5f0130'
assert 'assets/core-art.js' in h.paths and 'assets/stellar.webp' in h.paths
assert 'assets/world.js' in h.paths and 'assets/world.css' in h.paths
assert len(list((root/'assets/fonts').glob('*.ttf')))==4
assert len(list((root/'assets/fonts').glob('*OFL.txt')))==3
assert s.count('data-service-choice=')==8
assert all(key in h.ids for key in ['order-scenario','run-order','workflow-result','similar-project','draft-inquiry','inquiry-message','inquiry-email','core-menu-open'])
print('Static checks passed.')
