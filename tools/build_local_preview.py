from pathlib import Path
import base64,re,mimetypes,sys
root=Path(__file__).resolve().parents[1]/'public'
s=(root/'index.html').read_text(encoding='utf-8')
for name in ['portfolio.css','moving-core.css','future.css','world.css','guide.css','try.css']:
    s=s.replace(f'<link rel="stylesheet" href="/assets/{name}">','<style>\n'+(root/'assets'/name).read_text(encoding='utf-8')+'\n</style>')
for name in ['portfolio.js','core-art.js','core-gl.js','moving-core.js','fx.js','world.js','guide-answers.js','guide.js']:
    # The inline script retains defer semantics because it is moved below the body.
    s=s.replace(f'<script src="/assets/{name}" defer></script>','')
    script=(root/'assets'/name).read_text(encoding='utf-8')
    assert '</script' not in script.lower()
    s=s.replace('</body>','<script>\n'+script+'\n</script>\n</body>')
# One size of the portrait stands in for the responsive set in the single file.
s,count=re.subn(r'\s(?:srcset|sizes)="[^"]*"(?=[^>]*alt="Semi-realistic portrait)','',s);assert count==2
portraits=['assets/about-800.webp',*['assets/about-open-%d.webp'%w for w in (480,800,1120)]]
for asset in [*portraits,*[x.relative_to(root).as_posix() for x in (root/'assets/fonts').glob('*.ttf')],'assets/stellar.webp','images/saas-infographic.png','assets/try/robot-builder.webp','assets/try/robot-farm.webp','resume.pdf']:
    # Windows may not register these types, so name them explicitly.
    kind={'.ttf':'font/ttf','.webp':'image/webp'}.get(Path(asset).suffix) or mimetypes.guess_type(asset)[0]
    data='data:'+kind+';base64,'+base64.b64encode((root/asset).read_bytes()).decode()
    s=s.replace('"/'+asset+'"','"'+data+'"')
    if asset=='resume.pdf':
        # File URL browsers can block a PDF data URI in a new tab. Download explicitly.
        s=s.replace(f'href="{data}" target="_blank" rel="noopener"',f'href="{data}" download="Rami_Afif_Resume.pdf"')
        s=s.replace(f'href="{data}" download>',f'href="{data}" download="Rami_Afif_Resume.pdf">')
# Guide clips travel inside the file when they exist; without one the guide shows text only.
for clip in sorted((root/'assets/voice').glob('*.mp3')):
    s=s.replace("'/assets/voice/"+clip.name+"'","'data:audio/mpeg;base64,"+base64.b64encode(clip.read_bytes()).decode()+"'")
s=s.replace('<meta name="viewport"','<meta name="robots" content="noindex,nofollow">\n  <meta name="viewport"',1)
licenses='\n'.join(x.read_text(encoding='utf-8') for x in sorted((root/'assets/fonts').glob('*OFL.txt')))
s=s.replace('</body>', '<script type="text/plain" id="font-licenses">'+licenses+'</script>\n</body>')
assert not re.search(r'(?:(?:href|src)="|url\(")/(?:assets/|images/|resume.pdf)',s)
assert 'data:image/webp' in s and not re.search(r'["\']/assets/about',s)
Path(sys.argv[1]).write_text(s,encoding="utf-8")
