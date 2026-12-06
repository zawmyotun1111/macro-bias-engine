"""Repeatable Chromium checks; localhost only, no provider requests or deployments."""
import http.server
import pathlib
import shutil
import threading
import subprocess
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

root = pathlib.Path(__file__).resolve().parents[1]
browser = next((shutil.which(name) for name in ['chromium', 'chromium-browser', 'google-chrome'] if shutil.which(name)), None)
if not browser:
    raise SystemExit('Chromium or Google Chrome is required')
bootstrap = subprocess.check_output(['node', '-e', "console.log(JSON.stringify(require('./macro-data.js').emptySnapshot()))"], cwd=root)

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(root), **kwargs)
    def translate_path(self, path):
        if path.startswith('/macro-bias-engine/'):
            path = path[len('/macro-bias-engine'):]
        return super().translate_path(path)
    def do_GET(self):
        if urlsplit(self.path).path in ['/data/economic-data.json', '/macro-bias-engine/data/economic-data.json']:
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(bootstrap)
        else:
            super().do_GET()
    def log_message(self, *args):
        pass

def responsive_and_pwa_checks(app, port):
    sizes = [(320,568),(375,812),(390,844),(430,932),(768,1024),(820,1180),(1024,768),(1280,900),(1920,1080)]
    failure_context = app.new_context()
    failure_page = failure_context.new_page()
    failure_page.route('**/data/economic-data.json*', lambda route: route.abort())
    failure_page.goto(f'http://127.0.0.1:{port}/macro-bias-engine/')
    failure_page.wait_for_function("document.getElementById('refreshStatus').textContent.includes('Refresh failed')")
    assert failure_page.locator('#v2bias').inner_text() == 'Insufficient Macro Data'
    assert failure_page.locator('#v2score').inner_text() == '—'
    assert failure_page.locator('#prob').inner_text() == 'No macro confidence estimate'
    assert failure_page.locator('#bulltxt').inner_text() == 'Bullish —'
    failure_context.close()
    print('PASS first-load API snapshot failure: no fabricated scores or confidence')
    for width,height in sizes:
        context = app.new_context(viewport={'width':width,'height':height}, is_mobile=width<=1024, has_touch=width<=1024)
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(f'http://127.0.0.1:{port}/macro-bias-engine/')
        page.wait_for_function("document.getElementById('refreshStatus').textContent.includes('Published snapshot')")
        assert page.locator('#v2bias').inner_text() == 'Insufficient Macro Data'
        assert page.locator('#v2score').inner_text() == '—'
        page.locator('#trend').select_option('-1')
        page.locator('#structure').select_option('-1')
        for field,value in {'entry':'100','stop':'110','target':'80','capital':'50000','riskpct':'0.5'}.items():
            page.locator('#'+field).fill(value)
        page.locator('#runV2').click()
        assert page.locator('#v2bias').inner_text() == 'Insufficient Macro Data'
        assert page.locator('#trend').input_value() == '-1'
        assert page.locator('#entry').input_value() == '100'
        assert '25.0000 units' in page.locator('#riskresult').inner_text()
        assert '1:2.00' in page.locator('#riskresult').inner_text()
        assert 'D1 Trend' in page.locator('#v2reasons').inner_text()
        page.locator('details').evaluate_all('(items)=>items.forEach(item=>item.open=true)')
        page.locator('#verifiedSource').fill('https://www.ismworld.org/'+'report-reference-'*20)
        bounds = page.evaluate("""() => ({
          viewport:window.innerWidth, content:document.documentElement.scrollWidth,
          overflow:[...document.querySelectorAll('input,select,button,.card,.data,.result,#riskresult')]
            .filter(el=>el.getClientRects().length)
            .filter(el=>{const r=el.getBoundingClientRect();return r.left< -1 || r.right>innerWidth+1})
            .map(el=>el.id||el.className)
        })""")
        assert bounds['content'] <= bounds['viewport'], (width,bounds)
        assert not bounds['overflow'], (width,bounds)
        for row in page.locator('.data').all():
            values = row.locator('input')
            if values.count() == 3:
                boxes = [values.nth(i).bounding_box() for i in range(3)]
                assert all(box['width'] >= 44 for box in boxes), (width,boxes)
                assert boxes[0]['x']+boxes[0]['width'] <= boxes[1]['x']+1
                assert boxes[1]['x']+boxes[1]['width'] <= boxes[2]['x']+1
        if width in [390,768]:
            page.evaluate('navigator.serviceWorker.ready')
            page.wait_for_function('navigator.serviceWorker.controller !== null')
            page.locator('#refreshData').click()
            page.wait_for_function("!document.getElementById('refreshData').disabled")
            scope = page.evaluate('navigator.serviceWorker.ready.then(r=>r.scope)')
            assert scope.endswith('/macro-bias-engine/')
            context.set_offline(True)
            page.reload()
            page.wait_for_function("document.getElementById('refreshStatus').textContent.includes('Published snapshot')")
            assert page.locator('#v2bias').inner_text() == 'Insufficient Macro Data'
            assert page.locator('#score').inner_text() == '—'
        assert not errors, errors
        context.close()
        print(f'PASS viewport {width}x{height}: bounds, economic columns, D1 and risk preserved')
    print('PASS project-path PWA and offline empty-data checks on phone and tablet')

server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
try:
    with sync_playwright() as p:
        app = p.chromium.launch(executable_path=browser, headless=True, args=['--no-sandbox','--disable-dev-shm-usage'])
        page = app.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(f'http://127.0.0.1:{server.server_port}/tests/browser.html')
        page.wait_for_function("/^(PASS|FAIL) /.test(document.getElementById('result').textContent)", timeout=20000)
        result = page.locator('#result').inner_text()
        if not result.startswith('PASS ') or errors:
            raise SystemExit('Browser integration failed: '+result+'\\n'+'\\n'.join(errors))
        print(result)
        page.close()
        responsive_and_pwa_checks(app,server.server_port)
        app.close()
finally:
    server.shutdown()
