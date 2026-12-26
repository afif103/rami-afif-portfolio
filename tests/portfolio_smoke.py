"""Browser smoke checks for the moving Core candidate (requires Playwright + Chromium)."""
from contextlib import contextmanager
from pathlib import Path
from threading import Thread
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from playwright.sync_api import sync_playwright
import hashlib, os
ROOT=Path(__file__).resolve().parents[1]; PUBLIC=ROOT/'public'
@contextmanager
def serve():
    with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(PUBLIC))) as s:
        t=Thread(target=s.serve_forever,daemon=True);t.start()
        try:yield f'http://127.0.0.1:{s.server_port}/'
        finally:s.shutdown();t.join()
with serve() as url,sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce')
    errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
    assert pg.goto(url,wait_until='networkidle').status==200
    assert pg.title()=='Rami Afif — AI & Automation Engineer'
    assert pg.locator('#moving-core').is_visible()
    assert pg.locator('#background-motion').get_attribute('aria-pressed')=='false'
    assert pg.locator('#moving-core').get_attribute('data-render')=='canvas'
    pg.locator('#core-orb').click()
    assert pg.locator('#command-dialog').is_visible()
    pg.locator('#command-dialog [data-service-choice="0"]').click()
    pg.wait_for_function("document.querySelector('#moving-core').dataset.dock==='demo'")
    pg.locator('#run-order').click()
    assert pg.locator('#remaining-stock').inner_text()=='4'
    pg.locator('#order-scenario').select_option('missing');pg.locator('#run-order').click()
    assert pg.locator('#remaining-stock').inner_text()=='5'
    assert pg.locator('#trace-notify').inner_text()=='Not sent'
    pg.locator('#similar-project').click();assert pg.locator('#inquiry-dialog').is_visible()
    assert 'missing information' in pg.locator('#inquiry-message').input_value()
    pg.locator('#inquiry-message').fill('Sample inquiry with & and ?')
    assert '%26' in pg.locator('#inquiry-email').get_attribute('href')
    pg.keyboard.press('Escape')
    pg.locator('#reset-order').click()
    assert pg.locator('#trace-notify').inner_text()=='Waiting'
    pg.locator('#storefront-image-open').click()
    assert pg.locator('#storefront-image-dialog').is_visible()
    assert pg.locator('#storefront-image-full img').count()==1
    pg.keyboard.press('Escape')
    assert pg.locator('#projects .previous').count()==2
    assert pg.locator('#projects .progress').count()==1
    pdf=pg.request.get(url+'resume.pdf')
    assert pdf.status==200 and hashlib.sha256(pdf.body()).digest()==hashlib.sha256((PUBLIC/'resume.pdf').read_bytes()).digest()
    for w,h in [(320,800),(390,844),(768,1024),(1024,768),(1440,900),(844,390)]:
        pg.set_viewport_size({'width':w,'height':h})
        pg.locator('.brand').click()
        pg.wait_for_function("document.documentElement.scrollWidth <= document.documentElement.clientWidth+1")
        pg.locator('[data-core-module="0"]').click()
        pg.wait_for_function("""()=>{return ['services','demo'].includes(document.querySelector('#moving-core').dataset.dock)}""")
        assert pg.locator('#service-automation').is_visible()
    assert not errors,errors
    fallback=b.new_page()
    fallback.add_init_script("HTMLCanvasElement.prototype.getContext=function(){return null}")
    fallback.goto(url,wait_until='networkidle')
    assert fallback.locator('#moving-core').get_attribute('data-render')=='static'
    assert not fallback.locator('#depth-canvas').is_visible()
    fallback.locator('#core-menu-open').click()
    assert fallback.locator('#command-dialog').is_visible()
    nojs=b.new_page(java_script_enabled=False)
    nojs.goto(url,wait_until='networkidle')
    assert nojs.locator('.core-static').is_visible()
    assert nojs.locator('#storefront-image-open').get_attribute('href')=='/images/saas-infographic.png'
    assert not nojs.locator('#workflow-example').is_visible()
    b.close()
print('Moving Core browser smoke checks passed.')
