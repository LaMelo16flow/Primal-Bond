# Both caves on the normal path (no graphics card): walls, puzzle, boss, chest, exit, frame rate
await page.wait_for_timeout(12000)
await page.evaluate("(()=>{const s=__pb.state(); s.party=[{species:'kharnling',level:40,xp:0,hp:900,trust:5,stage:0,path:null}]; s.flags={metMaren:true,hollowDone:true,license:true}; s.pos={x:6,z:-4}; __pb.startPlay();})()"); await page.wait_for_timeout(5000)
for i in (0, 1):
    await page.evaluate(f"document.querySelector('#skipcut')?.click(); __pb.enterCave(__pb.DUNGEONS[{i}])"); await page.wait_for_timeout(6000)
    f = await page.evaluate("new Promise(r=>{let n=0,t=performance.now();const k=()=>{n++;const d=performance.now()-t;d>6000?r((n/d*1000).toFixed(1)):requestAnimationFrame(k)};k()})")
    print(i, 'fps', f, await page.evaluate("typeof __pb.quality==='function'?__pb.quality():__pb.quality"), flush=True); await page.screenshot(path=OUT + f'/min_cave{i}.png')
    # push into every column, rock and the wall: the hero must never end inside one
    print('  inside solid:', await page.evaluate("""(async()=>{const D=__pb.DUNGEONS[%d],p=__pb.player.pos,bad=[];for(const c of D.cols){p.set(c.x+0.3,0,c.z+0.2);await new Promise(r=>setTimeout(r,260));const d=Math.hypot(p.x-c.x,p.z-c.z);if(d<c.r)bad.push([c.x-D.x,c.z-D.z,c.r,d].map(v=>v.toFixed(1)).join('/'));if(Math.hypot(p.x-D.x,p.z-D.z)>17.2)bad.push('out')}return D.cols.length+' tested, bad '+bad.join(' ')})()""" % i), flush=True)
    if i == 0: await page.evaluate("(()=>{const D=__pb.DUNGEONS[0]; D.sx=3; D.sz=-3.2; __pb.player.pos.set(D.x,0,D.z+3)})()")
    else:
        for k in range(3):
            await page.evaluate(f"(()=>{{const D=__pb.DUNGEONS[1],f=D.fires[{k}]; __pb.player.pos.set(f.x,0,f.z+1.6)}})()"); await page.wait_for_timeout(900); await page.keyboard.press('KeyE'); await page.wait_for_timeout(900)
        await page.evaluate("(()=>{const D=__pb.DUNGEONS[1]; __pb.player.pos.set(D.x,0,D.z+3)})()")
    st = 0
    for k in range(60):
        await page.wait_for_timeout(1500); await page.evaluate("(()=>{__pb.player.hp=999; const c=__pb.state().party[0]; if(c) c.hp=Math.max(c.hp,400)})()")
        if await page.evaluate("(()=>{const w=__pb.wilds.find(w=>w.state==='calm'&&Math.hypot(w.pos.x-__pb.player.pos.x,w.pos.z-__pb.player.pos.z)<40); if(!w)return false; const D=__pb.DUNGEONS.find(D=>Math.abs(D.x-w.pos.x)<30),dx=D.x-w.pos.x,dz=D.z-w.pos.z,L=Math.hypot(dx,dz)||1; __pb.player.pos.set(w.pos.x+dx/L*2.4,0,w.pos.z+dz/L*2.4); return true})()"):
            await page.wait_for_timeout(500); await page.keyboard.press('KeyE')
        st = await page.evaluate("JSON.stringify(__pb.state().dungeons||{})")
        if st.count('bossDone') > i: break
        if k % 10 == 5: print('   ', await page.evaluate("__pb.wilds.filter(w=>Math.hypot(w.pos.x-__pb.player.pos.x,w.pos.z-__pb.player.pos.z)<40).map(w=>w.species+' hp '+(w.hp|0)+'/'+(w.maxHp|0)+' at '+(w.pos.x-__pb.player.pos.x|0)+','+(w.pos.z-__pb.player.pos.z|0)+' '+w.state).join(' ; ')"), flush=True)
        if k == 6: await page.screenshot(path=OUT + f'/min_boss{i}.png')
    print('  boss', k * 1.5, 's', st, flush=True)
    await page.evaluate(f"(()=>{{const D=__pb.DUNGEONS[{i}]; __pb.player.pos.set(D.x,0,D.z-3.6)}})()"); await page.wait_for_timeout(1200); await page.keyboard.press('KeyE'); await page.wait_for_timeout(1500)
    await page.evaluate(f"(()=>{{const D=__pb.DUNGEONS[{i}]; __pb.player.pos.set(D.x,0,D.z+15.6)}})()"); await page.wait_for_timeout(1200); await page.keyboard.press('KeyE'); await page.wait_for_timeout(2000)
    print('  after', await page.evaluate("[JSON.stringify(__pb.state().dungeons), __pb.player.pos.x|0, __pb.player.pos.z|0].join(' ')"), flush=True)
