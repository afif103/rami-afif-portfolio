"""Create an isolated test copy under a local server's document root. Never deploy staging files."""
from pathlib import Path
import sys,subprocess,shutil
base=Path(__file__).resolve().parents[1]
out=Path(sys.argv[1]).resolve()
page=(base/'public/index.html').read_text(encoding='utf-8')
for name,js in [('fallback','HTMLCanvasElement.prototype.getContext=()=>null'),('reduced',"""const orig=window.matchMedia.bind(window);window.matchMedia=q=>q.includes('prefers-reduced-motion')?{matches:true}:orig(q)""")]:
    (out/(name+'.html')).write_text(page.replace('<head>','<head><script>'+js+'</script>',1),encoding='utf-8')
subprocess.run([sys.executable,str(base/'tools/build_local_preview.py'),str(out/'offline.html')],check=True)
shutil.copyfile(base/'tests/browser-qa/qa-local.html',out/'qa.html')
(out/'phone.html').write_text('<body style="margin:0;background:#111"><iframe style="border:0" width="390" height="844" src="/"></iframe><iframe style="border:0" width="320" height="800" src="/"></iframe>')
