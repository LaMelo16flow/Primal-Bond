# Autonomous combat: nobody presses a move key. Wild Kin of every species, then both bosses. The hero only dodges when a blow aims at them.
page.set_default_timeout(60000)
await page.click('#btn-new'); await page.click('.slot-row button'); await page.wait_for_timeout(300)
await page.evaluate("""(()=>{const s=__pb.state(); s.party=[{species:'vaelynx',level:12,xp:0,hp:999,trust:40,stage:1,path:'calm'},{species:'fawnroot',level:12,xp:0,hp:999,trust:30,stage:0,path:null}]; s.flags={metMaren:true,hollowDone:true,license:true,road0:true,road1:true,twIntro:true,avIntro:true,fightHint:true}; s.time=10; s.pos={x:62,z:-160}; __pb.startPlay();
  window.__keys=[]; addEventListener('keydown',e=>__keys.push(e.code)); })()""")
await page.wait_for_timeout(2500)
async def fight(sp, lv, boss, secs):
    await page.evaluate(f"""(()=>{{ __pb.wildsList().slice().forEach(w=>__pb.removeWild(w)); const s=__pb.state(); __pb.heal(); s.php=100; const p=__pb.player.pos;
      const w=__pb.spawnWild('{sp}',{lv},p.x+4,p.z+3,{{story:true,boss:{str(boss).lower()},scale:{1.7 if boss else 1},aggroRange:20}}); w.zone={{x:p.x,z:p.z,r:10}}; window.__w=w; window.__t0=performance.now(); __pb.engage(w); }})()""")
    for i in range(secs):
        await page.wait_for_timeout(1000)
        st = await page.evaluate("({s:__w.state, hp:Math.round(__w.hp/__w.maxHp*100), k:__pb.state().party.map(k=>Math.round(k.hp)), php:Math.round(__pb.state().php??100), ph:__pb.phase, y:performance.now()-__t0|0})")
        if st['s'] != 'aggro' or st['ph'] != 'play': break
    print(f"{sp:10} lv{lv} {'BOSS' if boss else ''} -> {st}", flush=True)
for sp in ['kharnling','solvyrm','umbrisk','vaelynx','thalossk','fawnroot','mossgrim','gloamkit','magmaw','quartzback','geyserpup','solflare','thornling','ashwisp']: await fight(sp, 11, False, 40)
await page.screenshot(path=OUT + '/auto_hud.png')
await page.evaluate("(()=>{const s=__pb.state(); s.party.forEach(k=>{k.level=14;})})()"); await fight('sylvara', 12, True, 110)
await page.screenshot(path=OUT + '/auto_boss.png')
await page.evaluate("(()=>{const s=__pb.state(); s.party.forEach(k=>{k.level=18;})})()"); await fight('kharnox', 16, True, 110)
print('move keys pressed:', await page.evaluate("__keys.filter(k=>/Digit/.test(k)).length"))
