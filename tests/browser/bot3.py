await page.set_viewport_size({'width':1280,'height':720})
await page.evaluate("localStorage.setItem('pb_quality','min'); localStorage.setItem('pb_quality_mode','manual')"); await page.reload(); await page.wait_for_timeout(5000)
errs=[]; page.on('pageerror', lambda e: errs.append(str(e)))
await page.click('#btn-new'); await page.click('.slot-row button'); await page.wait_for_timeout(400); await page.click('#cc-done'); await page.wait_for_timeout(500)
await page.evaluate("""(()=>{const s=__pb.state(); s.time=12; s.party=[{species:'kharnling',level:24,xp:0,hp:500,trust:5,stage:0,path:null}]; s.flags={metMaren:true,hollowDone:true,license:true,twOpen:true,avOpen:true}; s.rival={c:1,t:1,h:1,a:1}; s.inv={berry:5,fish:2,potion:2}; s.pos={x:-12,z:-12}; __pb.startPlay();})()""")
await page.wait_for_timeout(3000)
if (await page.evaluate('__pb.phase')) == 'menu': await page.keyboard.press('Escape')
for i in range(4): await page.keyboard.press('Enter'); await page.wait_for_timeout(150)
await page.wait_for_timeout(1500)
await page.evaluate("__pb.arenaStart(0)")
for r in range(60):
  st = await page.evaluate("JSON.stringify([__pb.phase, __pb.wilds.filter(w=>String(w.trainer).startsWith('arena')).map(w=>[w.trainer, w.state, Math.round(w.hp)]), (__pb.state().arena||{}).won])")
  if r % 6 == 0: print('>', r, st)
  if '"won"' in st or ('bronze' in st): break
  w = await page.evaluate("(()=>{const w=__pb.wilds.find(w=>String(w.trainer).startsWith('arena')); if(!w) return 'none'; return w.state})()")
  if w == 'calm':
    p = await page.evaluate("(()=>{const w=__pb.wilds.find(w=>String(w.trainer).startsWith('arena')); __pb.player.pos.set(w.pos.x+1.2,0,w.pos.z+1.2); return 1})()")
    await page.wait_for_timeout(400); await page.keyboard.press('KeyE'); await page.wait_for_timeout(1500)
    for i in range(4): await page.keyboard.press('Enter'); await page.wait_for_timeout(300)
  else:
    for k in range(4): await page.keyboard.press(['Digit1','Digit2','Digit3','Digit4'][k]); await page.wait_for_timeout(350)
print('> final', await page.evaluate("JSON.stringify([__pb.phase, __pb.state().arena, __pb.state().trophies, __pb.state().shards])"))
print('> errors', errs[:5])
