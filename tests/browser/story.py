# The whole story as a player would do it: New Game to the end of Chapter 2. Walks up to people, presses E, reads, chooses; the Kin fights by itself.
page.set_default_timeout(60000)
log = lambda *a: print(*a, flush=True)
S = "__pb.state()"
async def flag(f): return await page.evaluate(f"!!__pb.state().flags.{f}")
async def drain(n=200, pick=0):
    for i in range(n):
        d = await page.evaluate("({hid:document.getElementById('dialogue').classList.contains('hidden'), ch:document.querySelectorAll('#dialogue .choices button').length, ph:__pb.phase, st:!document.getElementById('starter').classList.contains('hidden')})")
        if d['st']: await page.evaluate("document.querySelector('.scard').click()"); await page.wait_for_timeout(600)
        elif d['hid'] and d['ph'] == 'play':
            await page.wait_for_timeout(500)
            if await page.evaluate("document.getElementById('dialogue').classList.contains('hidden') && __pb.phase==='play'"): return True
        elif d['ch']: await page.evaluate(f"document.querySelectorAll('#dialogue .choices button')[{pick}]?.click()")
        else: await page.evaluate("document.getElementById('dialogue').click()")
        await page.wait_for_timeout(170)
    log('  STUCK', await page.evaluate("({ph:__pb.phase, tx:document.querySelector('#dialogue .text').textContent, st:document.getElementById('starter').className})")); return False
async def go(x, z): await page.evaluate(f"(()=>{{__pb.player.pos.set({x},0,{z}); if(__pb.comp) __pb.comp.pos.set({x}+1,0,{z}+1);}})()"); await page.wait_for_timeout(900)
async def near(npc): 
    await page.evaluate(f"(()=>{{const n=__pb.npcs.find(q=>q.id==='{npc}'); __pb.player.pos.set(n.pos.x+Math.sin(n.yaw)*1.6,0,n.pos.z+Math.cos(n.yaw)*1.6);}})()"); await page.wait_for_timeout(700)
async def talk(npc, pick=0):
    await near(npc); it = await page.evaluate("(__pb.findInteract()||{}).type"); await page.keyboard.press('KeyE'); await page.wait_for_timeout(500)
    if it != 'talk': log('  !! at', npc, 'the prompt was', it)
    return await drain(pick=pick)
async def fight(secs=150):
    t = 0
    for i in range(secs * 2):
        st = await page.evaluate("(()=>{const w=__pb.engaged; return {e:!!w, s:w&&w.state, ph:__pb.phase, busy:!document.getElementById('dialogue').classList.contains('hidden'), aim:!!(w&&w.wind&&w.wind.atPlayer)}})()")
        if st['busy'] or st['ph'] != 'play': await drain(); continue
        if st['e'] and st['s'] == 'calm':
            await page.evaluate("(()=>{const w=__pb.engaged; if(w) __pb.player.pos.set(w.pos.x+2,0,w.pos.z+2);})()"); await page.wait_for_timeout(700); await page.keyboard.press('KeyE'); await page.wait_for_timeout(900); await drain(200)
            if not await page.evaluate("!!__pb.engaged"): return i / 2
        if not st['e']: 
            t += 1
            if t > 5: return i / 2
        if st['aim']: await page.keyboard.press('Space')
        await page.wait_for_timeout(500)
    log('  FIGHT TOO LONG'); return -1
await page.evaluate("window.__pbAutoBond = true")
await page.click('#btn-new'); await page.click('.slot-row button'); await page.wait_for_timeout(400); await page.click('#cc-done'); await page.wait_for_timeout(1500)
await drain(); log('1 new game', await page.evaluate("__pb.phase"))
await talk('maren'); await page.wait_for_timeout(500); await drain(); log('2 starter', await page.evaluate("JSON.stringify(__pb.state().party.map(k=>k.species+k.level))"), 'metMaren', await flag('metMaren'))
await go(6, 26); log('3 beach fight', await fight(), 's hollowDone', await flag('hollowDone'), await page.evaluate("__pb.state().party.length"))
await talk('maren'); log('4 license', await flag('license'))
for i, (x, z) in enumerate([(32, 4), (-38, -8), (32, 4), (-38, -8)]):
    if await page.evaluate("(__pb.state().flags.bondCount||0)>=2"): break
    await go(x, z); 
    for k in range(12):
        await page.wait_for_timeout(1000)
        if await page.evaluate("!!__pb.engaged"): break
        await page.evaluate("(()=>{const p=__pb.player.pos, w=__pb.wildsList().find(w=>w.state==='wander'&&!w.story&&Math.hypot(w.pos.x-p.x,w.pos.z-p.z)<40); if(w) p.set(w.pos.x+4,0,w.pos.z);})()")
    await fight()
log('5 coast bonds', await page.evaluate("__pb.state().flags.bondCount"), await page.evaluate("JSON.stringify(__pb.state().party.map(k=>k.species+k.level))"))
await page.evaluate("(()=>{const s=__pb.state(); s.party.forEach(k=>{k.level=Math.max(k.level,12);}); s.shards=6; __pb.heal();})()")
await go(0, -100); await page.wait_for_timeout(1500); await drain(); log('6 road scene', await flag('road0'))
await go(0, -330); await page.wait_for_timeout(2500); await drain(); await page.wait_for_timeout(2500); await drain(); log('7 Thornwood arrival', await flag('twOpen'), await flag('twIntro'))
await talk('soldier'); log('8 soldier fight', await fight(), 'freed', await flag('chainFreed'))
await talk('corin'); log('9 corin fight', await fight(), 'corinBeat', await flag('corinBeat'))
await talk('tavi'); log('10 tavi', await flag('taviMet'))
await page.evaluate("__pb.heal()"); await go(0, -440); await page.wait_for_timeout(2500); await drain(); log('11 SYLVARA', await fight(), 's sylvaraDone', await flag('sylvaraDone')); await page.wait_for_timeout(1500); await drain(); log('   phase', await page.evaluate("__pb.phase"), 'boss feat', await page.evaluate("(__pb.state().feats||{}).boss"))
await page.evaluate("(()=>{const s=__pb.state(); s.party.forEach(k=>{k.level=Math.max(k.level,17);}); __pb.heal();})()")
await go(0, -520); await page.wait_for_timeout(1500); await drain(); await go(0, -715); await page.wait_for_timeout(2500); await drain(); await page.wait_for_timeout(2500); await drain(); log('12 Ashveil arrival', await flag('avOpen'), await flag('avIntro'))
await talk('voss'); log('13 bastion', await fight(), 'vossDone', await flag('vossDone'))
E = await page.evaluate("import('./js/world.js').then(W=>W.AV_PLACES.elaraCamp)"); await go(E['x'], E['z']); await page.wait_for_timeout(1500); await drain(); log('14 journal', await flag('journal'))
await talk('wren'); log('15 surge', await fight(), 'surgeDone', await flag('surgeDone'))
await page.evaluate("__pb.heal()"); F = await page.evaluate("import('./js/world.js').then(W=>W.AV_PLACES.forge)"); await go(F['x'], F['z'] + 11); await page.wait_for_timeout(2500); await drain(); log('16 KHARNOX', await fight(), 's kharnoxDone', await flag('kharnoxDone')); await page.wait_for_timeout(1500); await drain(); log('   phase', await page.evaluate("__pb.phase"))
await page.evaluate("__pb.fastTravel() && 0"); await page.wait_for_timeout(900); log('17 travel list', await page.evaluate("[...document.querySelectorAll('#dialogue .choices button')].map(b=>b.textContent).join(' | ')")); await page.evaluate("document.querySelectorAll('#dialogue .choices button')[0].click()"); await page.wait_for_timeout(3000); await drain(); log('   now at', await page.evaluate("[__pb.phase,__pb.player.pos.x|0,__pb.player.pos.z|0].join()"))
await page.evaluate("__pb.save(true)"); await page.wait_for_timeout(300); log('18 saved', await page.evaluate("!!localStorage.getItem('pb_save_v3_1')"), 'index', await page.evaluate("JSON.stringify(Object.entries(__pb.state().kinLog||{}).map(([k,v])=>k+':'+v.calm))"))
