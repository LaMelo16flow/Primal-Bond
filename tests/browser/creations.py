# Creations from My workplace: list.json with an enemy, a friend and a thing in the village. The enemy fights, falls, and gives no bond.
page.set_default_timeout(20000)
await page.click('#btn-new'); await page.click('.slot-row button'); await page.wait_for_timeout(300)
await page.evaluate("""(()=>{const s=__pb.state(); s.party=[{species:'kharnling',level:14,xp:0,hp:500,trust:25,stage:0,path:null}]; s.flags={metMaren:true,hollowDone:true,license:true}; s.time=11; s.pos={x:4,z:12}; __pb.startPlay();})()""")
await page.wait_for_timeout(4000)
info = "import('./js/creations.js').then(m => m.creations.filter(Boolean).map(c => ({n: c.e.name, off: !!c.off, home: c.home && [c.home.x|0, c.home.z|0], moves: c.m.moves, h: +c.m.size.y.toFixed(2), wild: c.w && c.w.state, pos: c.obj && [+c.obj.position.x.toFixed(1), +c.obj.position.z.toFixed(1)]})))"
print(await page.evaluate(info))
async def look(name, file):
    await page.evaluate("""(async n => { const m = await import('./js/creations.js'), c = m.creations.find(c => c && c.e.name === n), p = c.w ? c.w.pos : c.obj ? c.obj.position : c.home; const P = __pb.player; P.pos.set(p.x + 2.4, P.pos.y, p.z + 3.4); const y = Math.atan2(P.pos.x - p.x, P.pos.z - p.z); __pb.setCamYaw(y); P.yaw = y + Math.PI; })""" + f"('{name}')")
    await page.wait_for_timeout(900); await page.screenshot(path=OUT + file)
await look('Moss Stag', '/cr_friend.png'); await look('Crate', '/cr_thing.png'); await look('Forge Hound', '/cr_enemy.png')
await page.wait_for_timeout(1500); await page.screenshot(path=OUT + '/cr_fight.png'); print(await page.evaluate(info))
print('dex and party before', await page.evaluate("[__pb.state().party.length, __pb.wilds.map(w=>[w.species,w.displayName,w.level,w.state,Math.round(w.hp)])]"))
for i in range(60):
    st = await page.evaluate("""(()=>{const w=__pb.wilds.find(w=>w.creation); if(!w) return 'gone'; const s=__pb.state(); s.party[0].hp=500; if(w.state!=='flee') { __pb.useMove(i=Math.floor(Math.random()*3)); } return w.state+' '+Math.round(w.hp); })()""".replace('i=Math','Math'))
    if i % 8 == 0 or st == 'gone': print(i, st)
    if st == 'gone': break
    await page.wait_for_timeout(700)
