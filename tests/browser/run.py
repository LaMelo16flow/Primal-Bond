import asyncio, sys, subprocess, time, os
from playwright.async_api import async_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
THREE = '/home/claude/test/node_modules/three/build/three.module.js'
OUT = os.environ.get('PB_SHOTS', '/tmp/pb_shots')
os.makedirs(OUT, exist_ok=True)

async def main(script):
    srv = subprocess.Popen(['python3', '-m', 'http.server', '8765', '-d', ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(0.8)
    errors = []
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
            mob = 's3' in script or bool(os.environ.get('PB_TOUCH'))
            ctx = await b.new_context(**({'is_mobile': True, 'has_touch': True, 'viewport': {'width': 844, 'height': 390}} if mob else {'viewport': {'width': 1280, 'height': 720}}))
            page = await ctx.new_page()
            page.on('console', lambda m: errors.append(f'[{m.type}] {m.text}') if m.type in ('error', 'warning') else None)
            page.on('pageerror', lambda e: errors.append(f'[pageerror] {e}'))
            async def route(r):
                rel = r.request.url.split('/three@0.170.0/')[1]
                await r.fulfill(path='/home/claude/test/node_modules/three/' + rel, content_type='application/javascript')
            await page.route('https://cdn.jsdelivr.net/**', route)
            await page.goto('http://localhost:8765/' + ('showcase.html' if 'show' in script else 'index.html'))
            await page.wait_for_timeout(2500)
            ns = {'page': page, 'OUT': OUT, 'asyncio': asyncio}
            exec(compile('async def __s():\n' + '\n'.join('    ' + l for l in open(script).read().splitlines()), script, 'exec'), ns)
            try:
                await ns['__s']()
            except Exception as ex:
                errors.append('SCRIPT: ' + str(ex)[:200])
            await b.close()
    finally:
        srv.terminate()
    print('\n'.join(errors[:40]) or 'no console errors')

asyncio.run(main(sys.argv[1]))
