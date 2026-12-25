# Visual review at High: regions, conversations, Kin and the masked Choir scene. PB_TAG names the pictures; PB_ONLY=a,b picks parts.
import os
tag = os.environ.get('PB_TAG', 'now'); only = os.environ.get('PB_ONLY', '').split(',') if os.environ.get('PB_ONLY') else None
want = lambda n: not only or n in only
page.set_default_timeout(60000)
await page.evaluate("localStorage.setItem('pb_quality','high'); localStorage.setItem('pb_quality_mode','manual')")
await page.reload(); await page.wait_for_timeout(9000)
if want('title'): await page.screenshot(path=OUT + f'/look_{tag}_title.png')
await page.click('#btn-new'); await page.click('.slot-row button'); await page.wait_for_timeout(300)
await page.evaluate("""(()=>{const s=__pb.state(); s.party=[{species:'kharnling',level:20,xp:0,hp:300,trust:25,stage:0,path:null}]; s.flags={metMaren:true,hollowDone:true,license:true,sylvaraDone:true,road0:true,road1:true,twIntro:true,avIntro:true,twOpen:true,avOpen:true}; s.time=10; s.pos={x:6,z:-4}; __pb.startPlay();})()""")
await page.wait_for_timeout(4000)
for name, x, z, yaw in [('town', 6, -4, 0.6), ('beach', 6, 31, 2.6), ('road', 0, -150, 0.3), ('thornwood', 0, -370, 0.3), ('ashveil', 0, -800, 0.3), ('high', -290, -390, 0.8), ('lake', 330, -390, 2.2)]:
    if not want(name): continue
    await page.evaluate(f"__pb.player.pos.set({x},0,{z}); __pb.setCamYaw({yaw})")
    await page.wait_for_timeout(6000)
    await page.screenshot(path=OUT + f'/look_{tag}_{name}.png')
    print(name, await page.evaluate("[__pb.phase, __pb.player.pos.x|0, __pb.player.pos.z|0].join()"), flush=True)
for name, npc in [('talk_maren', 'maren'), ('talk_corin', 'corin'), ('talk_voss', 'voss')]:
    if not want(name): continue
    await page.evaluate(f"(()=>{{const n=__pb.npcs.find(q=>q.id==='{npc}'); __pb.player.pos.set(n.pos.x+Math.sin(n.yaw)*2, 0, n.pos.z+Math.cos(n.yaw)*2);}})()")
    await page.wait_for_timeout(2500)
    await page.evaluate(f"(()=>{{__pb.talk(__pb.npcs.find(q=>q.id==='{npc}'));}})()"); await page.wait_for_timeout(7000)
    await page.screenshot(path=OUT + f'/look_{tag}_{name}.png'); print(name, flush=True)
    for i in range(24):
        if await page.evaluate("document.querySelectorAll('#dialogue .choices button').length > 0 || document.getElementById('dialogue').classList.contains('hidden')"): break
        await page.evaluate("document.getElementById('dialogue').click()"); await page.wait_for_timeout(250)
    await page.wait_for_timeout(3500); await page.screenshot(path=OUT + f'/look_{tag}_{name}_pick.png')
    await page.evaluate("(document.querySelectorAll('#dialogue .choices button')[1]||document.getElementById('dialogue')).click()")
    for i in range(30):
        if await page.evaluate("document.getElementById('dialogue').classList.contains('hidden')"): break
        await page.evaluate("document.getElementById('dialogue').click()"); await page.wait_for_timeout(250)
    await page.wait_for_timeout(800)
if want('choir'):
    await page.evaluate("__pb.wildsList().slice().forEach(w=>__pb.removeWild(w)); __pb.player.pos.set(0,0,-430)"); await page.wait_for_timeout(2500)
    await page.evaluate("(()=>{const p=__pb.player.pos; __pb.cutscene(() => __pb.choirScene({x:p.x,y:0,z:p.z-9}));})()")
    for i in range(8):
        await page.wait_for_timeout(4200); await page.screenshot(path=OUT + f'/look_{tag}_choir{i}.png')
        print('choir', i, await page.evaluate("document.querySelector('#dialogue .text').textContent"), flush=True)
        for k in range(3): await page.evaluate("document.getElementById('dialogue').click()"); await page.wait_for_timeout(150)
