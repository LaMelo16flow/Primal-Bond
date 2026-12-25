# Pictures at a chosen level, as if a graphics card was found. PB_LEVEL=ultra|high, PB_SIZE=1280x720, PB_ONLY=a,b (places, night, cave)
import os, json
W, H = map(int, os.environ.get('PB_SIZE', '1280x720').split('x')); LV = os.environ.get('PB_LEVEL', 'ultra'); only = os.environ.get('PB_ONLY'); tag = os.environ.get('PB_TAG', LV)
page.set_default_timeout(280000)
await page.set_viewport_size({'width': 320, 'height': 180})
await page.evaluate("l => { localStorage.setItem('pb_force_gpu','1'); localStorage.setItem('pb_quality', l); localStorage.setItem('pb_quality_mode','manual'); }", LV)
await page.reload(); await page.wait_for_timeout(15000)
await page.evaluate("(()=>{const s=__pb.state(); s.party=[{species:'kharnling',level:10,xp:0,hp:300,trust:5,stage:0,path:null}]; s.flags={metMaren:true,hollowDone:true,license:true,sylvaraDone:true,road0:true,road1:true,twIntro:true,avIntro:true,twOpen:true,avOpen:true}; s.pos={x:6,z:-4}; __pb.startPlay();})()")
await page.wait_for_timeout(9000)
await page.set_viewport_size({'width': W, 'height': H})
await page.evaluate("document.querySelectorAll('#hud').forEach(e=>e.style.opacity=0)")
for name, x, z, yaw, kind in [('town', 6, -4, 0.6, ''), ('beach', 6, 31, 2.6, ''), ('sea', -20, 26, 0.0, ''), ('w1', 60, -178, 0.5, ''), ('tw', 0, -200, 0.2, ''), ('w3', 70, -590, 0.4, ''), ('water', 2, 28, 3.6, ''), ('lake', 330, -400, 1.2, ''), ('thorn', 0, -400, 0.4, ''), ('ash', 10, -760, 0.4, ''), ('talk', 6, -4, 0.6, 'talk')]:
    if only and name not in only.split(','): continue
    await page.evaluate(f"__pb.player.pos.set({x},0,{z}); __pb.setCamYaw({yaw})")
    if kind: await page.evaluate("(()=>{const n=__pb.npcs.find(n=>n.id==='maren')||__pb.npcs[0]; __pb.player.pos.set(n.pos.x+1.6,0,n.pos.z+1.6); __pb.talk(n);})()")
    await page.wait_for_timeout(22000)
    await page.screenshot(path=OUT + f'/{tag}_{name}.png')
    if os.environ.get('PB_AB'):
        await page.evaluate("__pb.cine.ao=0"); await page.wait_for_timeout(9000); await page.screenshot(path=OUT + f'/{tag}_{name}_noao.png'); await page.evaluate("__pb.cine.ao=1")
    print(name, await page.evaluate("[__pb.phase, typeof __pb.quality==='function'?__pb.quality():__pb.quality, __pb.player.pos.x|0, __pb.player.pos.z|0].join()"), flush=True)

if not only or 'night' in only:
    await page.evaluate("document.querySelector('#skipcut')?.click(); __pb.state().time=22.5; __pb.player.pos.set(6,0,24); __pb.setCamYaw(2.6)"); await page.keyboard.press('Space'); await page.wait_for_timeout(30000); await page.screenshot(path=OUT + f'/{tag}_night.png')
if not only or 'cave' in only:
    await page.evaluate("__pb.state().time=12; __pb.enterCave(__pb.DUNGEONS[+(0)])"); await page.wait_for_timeout(30000); await page.screenshot(path=OUT + f'/{tag}_cave.png')
    await page.evaluate("(()=>{const D=__pb.DUNGEONS[+(0)]; __pb.player.pos.set(D.x-3,0,D.z-7.5); __pb.setCamYaw(2.5)})()"); await page.wait_for_timeout(20000); await page.screenshot(path=OUT + f'/{tag}_caveback.png')
