"""Local browser smoke checks. Run using Python + Playwright + Chromium."""
from contextlib import contextmanager
from pathlib import Path
from threading import Thread
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from playwright.sync_api import sync_playwright
import hashlib, os

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / 'public'

@contextmanager
def serve():
    handler = partial(SimpleHTTPRequestHandler, directory=str(PUBLIC))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server:
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try: yield f'http://127.0.0.1:{server.server_port}/'
        finally: server.shutdown(); thread.join()

with serve() as url, sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    errors=[]
    page=browser.new_page(viewport={'width':1440,'height':900}, device_scale_factor=1)
    page.on('pageerror',lambda e:errors.append(str(e)))
    resp=page.goto(url,wait_until='networkidle')
    assert resp.status==200
    assert page.title()=='Rami Afif — AI & Automation Engineer'
    for section in ['about','services','projects','experience','skills','contact']:
        assert page.locator('#'+section).count()==1
    for href in page.locator('a[href^="#"]').evaluate_all("(els)=>els.map(e=>e.getAttribute('href'))"):
        assert page.locator(href).count()==1, href
    assert page.locator('#services article').count()==4
    assert page.locator('#about .about-portrait img').count()==1
    assert page.locator('#ai-core [data-core-module]').count()==4
    assert page.locator('#projects [data-tilt]').count()==4
    assert page.locator('#services .mini-object').count()==4
    assert page.locator('#projects .previous').count()==2
    assert page.locator('#projects .progress').count()==1
    assert page.get_by_role('link',name='Start a project').count()==2
    assert page.locator('#contact a[href^="mailto:"]').get_attribute('href').startswith('mailto:rami.afif88@gmail.com?subject=')
    assert page.locator('#ai-core').get_attribute('data-mode')=='interactive', page.locator('#core-status').inner_text()
    assert page.locator('#depth-canvas').is_visible()
    assert page.locator('#background-motion').get_attribute('aria-pressed')=='true'
    assert page.locator('#depth-canvas').evaluate("(el)=>getComputedStyle(el).pointerEvents")=='none'
    page.locator('#background-motion').click()
    assert page.locator('#background-motion').get_attribute('aria-pressed')=='false'
    page.locator('#background-motion').click()
    assert page.locator('#background-motion').get_attribute('aria-pressed')=='true'
    before=page.locator('#core-canvas').screenshot()
    page.locator('#core-canvas').focus()
    page.keyboard.press('ArrowRight'); page.keyboard.press('ArrowRight'); page.wait_for_timeout(350)
    after=page.locator('#core-canvas').screenshot()
    assert before!=after, 'keyboard should alter WebGL pixels'
    page.locator('#core-reset').click()
    page.locator('[data-core-module="1"]').focus()
    assert page.locator('#core-hint').inner_text()=='RAG & AI assistants'
    page.locator('[data-core-module="1"]').click()
    assert page.evaluate('location.hash')=='#service-rag'
    page.evaluate("window.scrollTo(0,0)")
    page.locator('#core-motion').click()
    assert page.locator('#ai-core').get_attribute('data-mode')=='still'
    assert page.locator('.core-poster').is_visible()
    page.locator('#core-motion').click()
    assert page.locator('#ai-core').get_attribute('data-mode')=='interactive'
    page.evaluate("window.scrollTo(0,0)")
    page.wait_for_timeout(250)
    if os.environ.get('SCREENSHOT_DIR'):
        out=Path(os.environ['SCREENSHOT_DIR']);out.mkdir(parents=True,exist_ok=True)
        page.screenshot(path=str(out/'desktop.png'), full_page=True)
        page.screenshot(path=str(out/'hero.png'))
    page.locator('#storefront-image-open').scroll_into_view_if_needed()
    assert page.locator('#storefront-image').evaluate('(img)=>img.complete && img.naturalWidth===1536')
    page.locator('#storefront-image-open').click()
    assert page.locator('#storefront-image-dialog').is_visible()
    assert page.locator('#storefront-image-full img').count()==1
    page.locator('#storefront-image-close').click()
    assert not page.locator('#storefront-image-dialog').is_visible()
    pdf=page.request.get(url+'resume.pdf')
    assert pdf.status==200 and pdf.body().startswith(b'%PDF')
    assert hashlib.sha256(pdf.body()).hexdigest()==hashlib.sha256((PUBLIC/'resume.pdf').read_bytes()).hexdigest()
    for width in [320,375,768,1024,1440]:
        page.set_viewport_size({'width':width,'height':850})
        page.wait_for_timeout(100)
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),f'Horizontal overflow at {width}'
    page.set_viewport_size({'width':390,'height':844})
    page.evaluate("window.scrollTo(0,0)")
    page.wait_for_timeout(200)
    if os.environ.get('SCREENSHOT_DIR'):
        page.screenshot(path=str(out/'mobile.png'),full_page=True)
    assert not errors,errors
    reduced=browser.new_page(reduced_motion='reduce')
    reduced.goto(url,wait_until='networkidle')
    assert reduced.locator('#ai-core').get_attribute('data-mode')=='still'
    assert reduced.locator('#core-motion').is_visible()
    assert reduced.locator('#background-motion').get_attribute('aria-pressed')=='false'
    assert reduced.locator('#depth-canvas').is_visible()
    reduced.locator('#core-motion').click()
    assert reduced.locator('#ai-core').get_attribute('data-mode')=='interactive'
    no_webgl=browser.new_page()
    no_webgl.add_init_script("const old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){if(t==='webgl')return null;return old.call(this,t,...a)}")
    no_webgl.goto(url,wait_until='networkidle')
    assert no_webgl.locator('#ai-core').get_attribute('data-mode')=='still'
    assert no_webgl.locator('.core-poster').is_visible()
    assert not no_webgl.locator('#core-motion').is_visible()
    no_js=browser.new_page(java_script_enabled=False)
    no_js.goto(url,wait_until='networkidle')
    assert no_js.locator('.core-poster').is_visible()
    assert no_js.locator('#services').is_visible()
    assert not no_js.locator('#depth-canvas').is_visible()
    assert not no_js.locator('#background-motion').is_visible()
    assert no_js.locator('#storefront-image-open').get_attribute('href')=='/images/saas-infographic.png'
    browser.close()
print('Portfolio smoke checks passed: responsive layout, service modules and navigation, portrait, tilt cards, project states, PDF, WebGL controls, reduced motion, WebGL unavailable, JavaScript disabled.')
