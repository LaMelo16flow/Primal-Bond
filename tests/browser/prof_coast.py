await page.set_viewport_size({'width':960,'height':540})
await page.evaluate("localStorage.removeItem('pb_quality'); localStorage.setItem('pb_quality_mode','auto')"); await page.reload(); await page.wait_for_timeout(5000)
await page.click('#btn-new'); await page.click('.slot-row button'); await page.wait_for_timeout(400); await page.click('#cc-done'); await page.wait_for_timeout(500)
for where in ["{x:6,z:-4}"]:
    await page.evaluate("""(()=>{const s=__pb.state(); s.time=11; s.party=[{species:'kharnling',level:10,xp:0,hp:300,trust:5,stage:0,path:null}]; s.flags={metMaren:true,hollowDone:true,license:true,bondCount:2,gateOpen:true,twOpen:true,twIntro:true,taviMet:true,sylvaraDone:true,avOpen:true,avIntro:true}; s.pos=%s; s.look={gender:"girl",tripo:"girl2"}; __pb.startPlay();})()""" % where)
    for i in range(20): await page.keyboard.press('Space'); await page.wait_for_timeout(300)
    await page.wait_for_timeout(16000)
    await page.evaluate('window.__prof={}')
    fps = await page.evaluate("new Promise(r=>{let n=0;const t0=performance.now();function f(){n++; if(performance.now()-t0<8000) requestAnimationFrame(f); else r(n/((performance.now()-t0)/1000));} requestAnimationFrame(f);})")
    await page.screenshot(path=OUT + '/pf_%d.png' % (1 if '705' in where else 0))
    print(where, 'fps %.2f' % fps, await page.evaluate('__pb.quality'), 'wilds', await page.evaluate("__pb.wilds.length"))

print('>', await page.evaluate("(()=>{const p=window.__prof; return [p.n, (p.u/p.n).toFixed(1), (p.r/p.n).toFixed(1), p.calls, p.tris]})()"))
