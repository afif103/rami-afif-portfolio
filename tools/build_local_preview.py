from pathlib import Path
import base64,re,mimetypes,sys
root=Path(__file__).resolve().parents[1]/'public'
s=(root/'index.html').read_text()
for name in ['portfolio.css','moving-core.css']:
    s=s.replace(f'<link rel="stylesheet" href="/assets/{name}">','<style>\n'+(root/'assets'/name).read_text()+'\n</style>')
for name in ['portfolio.js','core-art.js','moving-core.js']:
    # The inline script retains defer semantics because it is moved below the body.
    s=s.replace(f'<script src="/assets/{name}" defer></script>','')
    script=(root/'assets'/name).read_text()
    assert '</script' not in script.lower()
    s=s.replace('</body>','<script>\n'+script+'\n</script>\n</body>')
for asset in [*[x.relative_to(root).as_posix() for x in (root/'assets/fonts').glob('*.ttf')],'assets/stellar.webp','assets/portrait.webp','images/saas-infographic.png','resume.pdf']:
    data='data:'+mimetypes.guess_type(asset)[0]+';base64,'+base64.b64encode((root/asset).read_bytes()).decode()
    s=s.replace('"/'+asset+'"','"'+data+'"')
    if asset=='resume.pdf':
        # File URL browsers can block a PDF data URI in a new tab. Download explicitly.
        s=s.replace(f'href="{data}" target="_blank" rel="noopener"',f'href="{data}" download="Rami_Afif_Resume.pdf"')
        s=s.replace(f'href="{data}" download>',f'href="{data}" download="Rami_Afif_Resume.pdf">')
s=s.replace('<meta name="viewport"','<meta name="robots" content="noindex,nofollow">\n  <meta name="viewport"',1)
licenses='\n'.join(x.read_text() for x in sorted((root/'assets/fonts').glob('*OFL.txt')))
s=s.replace('</body>', '<script type="text/plain" id="font-licenses">'+licenses+'</script>\n</body>')
assert not re.search(r'(?:(?:href|src)="|url\(")/(?:assets/|images/|resume.pdf)',s)
Path(sys.argv[1]).write_text(s,encoding="utf-8")
