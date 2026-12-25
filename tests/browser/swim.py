# Wading and swimming at the Brinehollow beach: enter, swim, deep sea blocked, back to shore.
page.set_default_timeout(15000)
await page.click('#btn-new'); await page.click('.slot-row button'); await page.wait_for_timeout(300)
await page.evaluate("""(()=>{const s=__pb.state(); s.party=[{species:'kharnling',level:10,xp:0,hp:300,trust:25,stage:0,path:null}]; s.flags={metMaren:true,hollowDone:true,license:true}; s.pos={x:6,z:31}; __pb.startPlay();})()""")
await page.wait_for_timeout(2500)
# find the sea direction: the nearest deep point around the start
sea = await page.evaluate("""import('./js/world.js').then(W => { let best = null;
  for (let a = 0; a < 6.28; a += 0.2) for (let r = 2; r < 40; r += 1) { const x = 6 + Math.sin(a) * r, z = 31 + Math.cos(a) * r;
    if (W.WATER_Y - W.height(x, z) > 2.5) { let nearDeck = false; for (let q = 0; q <= r; q += 1) { const px = 6 + Math.sin(a) * q, pz = 31 + Math.cos(a) * q; if (__pb.DECKS.some(d => Math.hypot(d.x - px, d.z - pz) < Math.max(d.hx, d.hz) + 4)) nearDeck = true; } if (!nearDeck && (!best || r < best.r)) best = { a, r }; break; } }
  return best; })""")
print('sea direction', sea)
await page.evaluate(f"__pb.setCamYaw({sea['a']} + Math.PI)")   # camera behind the hero, facing the sea
await page.wait_for_timeout(300)
depth = "import('./js/world.js').then(W => +(W.WATER_Y - W.height(__pb.player.pos.x, __pb.player.pos.z)).toFixed(2))"
await page.keyboard.down('KeyW')
seen = []
for i in range(14):
    await page.wait_for_timeout(500)
    d = await page.evaluate(depth); seen.append(d)
    if i == 5: await page.screenshot(path=OUT + '/swim_wade.png')
    if d > 1.0 and not any(x > 1.0 for x in seen[:-1]): await page.wait_for_timeout(600); await page.screenshot(path=OUT + '/swim_swim.png')
await page.keyboard.up('KeyW')
print('depths walking out', seen)
print('max depth reached', max(seen), '(limit 2.2)', 'swim flag', await page.evaluate("__pb.player.swim"))
await page.wait_for_timeout(1200)
await page.screenshot(path=OUT + '/swim_tread.png')
print('lean', await page.evaluate("+(__pb.player.obj.userData.swimLean||0).toFixed(2)"))
await page.keyboard.down('KeyC'); await page.wait_for_timeout(60); await page.keyboard.up('KeyC'); await page.wait_for_timeout(150)
print('no jump in deep water', await page.evaluate("!__pb.player.jy"))
await page.keyboard.down('KeyS'); await page.wait_for_timeout(7000); await page.keyboard.up('KeyS'); await page.wait_for_timeout(800)
print('back on shore depth', await page.evaluate(depth), 'lean', await page.evaluate("+(__pb.player.obj.userData.swimLean||0).toFixed(2)"))
