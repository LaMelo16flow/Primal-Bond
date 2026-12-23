await page.set_viewport_size({'width':960,'height':540})
await page.evaluate("localStorage.setItem('pb_quality','min'); localStorage.setItem('pb_quality_mode','manual')"); await page.reload(); await page.wait_for_timeout(5000)
await page.click('#btn-new'); await page.click('.slot-row button'); await page.wait_for_timeout(400); await page.click('#cc-done'); await page.wait_for_timeout(500)
await page.evaluate("""(()=>{const s=__pb.state(); s.time=11; s.party=[{species:'kharnling',level:10,xp:0,hp:300,trust:5,stage:0,path:null}]; s.flags={metMaren:true,hollowDone:true,license:true}; s.pos={x:6,z:-4}; __pb.startPlay();})()""")
for i in range(8): await page.keyboard.press('Space'); await page.wait_for_timeout(200)
await page.wait_for_timeout(5000)
import random
errs=[]; page.on('pageerror', lambda e: errs.append(str(e)[:200])); page.on('console', lambda m: errs.append('console: '+m.text[:200]) if m.type=='error' else None)
await page.wait_for_timeout(4000)
await page.evaluate("(()=>{const f=__pb.state().flags; Object.assign(f,{metMaren:true,hollowDone:true,license:true,bondCount:2,gateOpen:true,road0:true,road1:true,twIntro:true,avIntro:true})})()")
keys=['KeyW','KeyA','KeyS','KeyD','Digit1','Digit2','Digit3','Digit4','Space','KeyE','KeyQ','KeyF','KeyR','KeyH','KeyG','ShiftLeft']
spots=[(0,0),(-26,20),(6,31),(0,-150),(10,-400),(-300,-400),(300,-400),(0,-560),(0,-760),(-330,-430),(308,-406)]
for (x,z) in spots:
  await page.evaluate(f"(()=>{{const p=__pb.player.pos;p.x={x};p.z={z};}})()")
  for i in range(40):
    k=random.choice(keys)
    if k=='KeyE':
      await page.keyboard.press(k)
    else:
      await page.keyboard.down(k); await page.wait_for_timeout(random.randint(60,300)); await page.keyboard.up(k)
    if await page.evaluate("!document.getElementById('dialogue').classList.contains('hidden')"):
      for j in range(6): await page.keyboard.press('Space'); await page.wait_for_timeout(80)
      await page.keyboard.press('Digit1')
  print('ok', x, z, 'phase', await page.evaluate("__pb.phase"), 'php', await page.evaluate("Math.round(__pb.state().php??100)"))
print('ERRORS', len(errs)); [print(e) for e in dict.fromkeys(errs)][:20]
