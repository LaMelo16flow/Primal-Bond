# Text size and high contrast: screenshots of settings, slot list, HUD and dialogue at each size.
CASES = [(1, False), (1.2, False), (1.4, True)]
SIZES = [(390, 760, 'phone'), (844, 390, 'land')] if __import__('os').environ.get('PB_TOUCH') else [(1280, 720, 'desk')]
page.set_default_timeout(8000)
import json
for vw, vh, tag in SIZES:
    await page.set_viewport_size({'width': vw, 'height': vh})
    for ts, hc in CASES:
        await page.evaluate("s => { localStorage.setItem('pb_settings', s); localStorage.setItem('pb_quality','min'); localStorage.setItem('pb_quality_mode','manual'); }", json.dumps({'textSize': ts, 'contrast': hc}))
        await page.reload(); await page.wait_for_timeout(4500)
        name = f"{tag}_{ts}{'_hc' if hc else ''}"
        await page.click('#btn-settings'); await page.wait_for_timeout(200)
        await page.click(".stabs button[data-t='display']"); await page.wait_for_timeout(200)
        await page.screenshot(path=OUT + f'/disp_set_{name}.png')
        print(name, 'ts var', await page.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--ts')"), 'hc', await page.evaluate("document.body.classList.contains('hc')"))
        await page.click('#s-close'); await page.wait_for_timeout(200)
        await page.click('#btn-new'); await page.click('.slot-row button'); await page.wait_for_timeout(300)
        await page.evaluate("""(()=>{const s=__pb.state(); s.party=[{species:'kharnling',level:10,xp:0,hp:300,trust:5,stage:0,path:null}]; s.flags={metMaren:true,hollowDone:true,license:true}; s.pos={x:6,z:-4}; __pb.startPlay();})()""")
        await page.wait_for_timeout(1500)
        await page.evaluate("import('./js/ui.js').then(U => { U.say('Maren', ['The Reconvergence is pulling the fragments together. Stay close to your Kin and keep your Tether strong, whatever happens on the road.']); })")
        await page.wait_for_timeout(1500)
        await page.screenshot(path=OUT + f'/disp_play_{name}.png')
        over = await page.evaluate("""[...document.querySelectorAll('#dialogue, #objective, .spanel, #hud *')].filter(e => e.offsetParent && (e.scrollWidth > e.clientWidth + 2) && getComputedStyle(e).overflowX === 'visible' && e.clientWidth > 0).map(e => e.id || e.className).slice(0, 6)""")
        print(' overflowing:', over)
