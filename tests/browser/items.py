# The hero's attack and the item system: combo, charge, bomb, net, loot, bag, quick keys, crafting, gear, plants. PB_LEVEL=high for pictures.
import os
LV = os.environ.get('PB_LEVEL'); page.set_default_timeout(200000)
if LV: await page.evaluate("l => { localStorage.setItem('pb_force_gpu','1'); localStorage.setItem('pb_quality', l); localStorage.setItem('pb_quality_mode','manual'); }", LV); await page.reload()
E = page.evaluate; await page.wait_for_timeout(14000)
await E("(()=>{const s=__pb.state(); s.party=[{species:'kharnling',level:9,xp:0,hp:300,trust:5,stage:0,path:null}]; s.flags={metMaren:true,hollowDone:true,license:true,fightHint:true}; s.pos={x:6,z:-60}; s.time=11; __pb.startPlay();})()"); await page.wait_for_timeout(5000)
await E("document.querySelector('#skipcut')?.click()")
ok = lambda n, v, x='': print(('ok   ' if v else 'FAIL ') + n, x, flush=True)
near = "(__pb.wilds.filter(w=>w.state!=='flee'&&!w.passive&&!w.boss).sort((a,b)=>Math.hypot(a.pos.x-__pb.player.pos.x,a.pos.z-__pb.player.pos.z)-Math.hypot(b.pos.x-__pb.player.pos.x,b.pos.z-__pb.player.pos.z))[0])"
async def foe(d=5):   # a healthy wild Kin in front of the hero; the partner stays out of it
    await E("d=>{const w=window.__w=%s; w.maxHp=w.hp=900; w.stunT=0; w.state='wander'; __pb.SETTINGS.autoMoves=false; const p=__pb.player; w.pos.set(p.pos.x+Math.sin(p.yaw)*d,0,p.pos.z+Math.cos(p.yaw)*d); __pb.state().php=100}" % near, d)
async def shot(n): await page.screenshot(path=OUT + f'/{LV or "min"}_{n}.png')
await foe(); h0 = 900
for i in range(3): await page.keyboard.press('KeyX'); await page.wait_for_timeout(330 if not LV else 60)
if LV:
    for i in range(6): await shot(f'c{i}'); await page.wait_for_timeout(30)
await page.wait_for_timeout(1500); h = await E("__w.hp"); ok('combo hits', h < h0, f'{h0}->{h} tether {await E("__pb.tetherV")}')
await foe(6); await page.wait_for_timeout(900); await page.keyboard.down('KeyX'); await page.wait_for_timeout(1700)
if LV: await shot('charge')
await page.keyboard.up('KeyX')
if LV:
    for i in range(4): await shot(f'b{i}'); await page.wait_for_timeout(30)
await page.wait_for_timeout(1300); ok('charged shot', await E("__w.hp") < 880, await E("__w.hp"))
await E("__pb.inv().bomb=3; __pb.inv().net=3"); await foe(6); await E("__pb.throwItem('bomb')")
if LV:
    for i in range(8): await page.wait_for_timeout(60); await shot(f'm{i}')
await page.wait_for_timeout(2500); ok('bomb', await E("__w.hp") < 890, await E("[__w.hp|0, __pb.inv().bomb].join()"))
await foe(6); await E("__pb.throwItem('net')"); await page.wait_for_timeout(1700)
if LV: await shot('net')
ok('net holds', await E("__w.stunT") > 0.5, await E("__w.stunT")); a = await E("[__w.pos.x,__w.pos.z]"); await page.wait_for_timeout(900); b = await E("[__w.pos.x,__w.pos.z]"); ok('it stands still', abs(a[0]-b[0]) + abs(a[1]-b[1]) < 0.3)
# a click in a fight is a blow; the partner finishes and it leaves thread
await foe(4); await E("__pb.engage(__w); __w.state='aggro'"); await page.mouse.click(640, 300); await page.wait_for_timeout(1300); ok('click strikes', await E("__w.hp") < 900, await E("__w.hp"))
await foe(4); await E("__w.maxHp=100;__w.hp=26;__w.state='aggro';__pb.engage(__w)"); await page.keyboard.press('KeyX'); await page.wait_for_timeout(1500); ok('it calms', await E("__w.state") == 'calm', await E("__w.state")); hp = await E("__w.hp"); await page.keyboard.press('KeyX'); await page.wait_for_timeout(1200); ok('a calm Kin is not hit', await E("__w.hp") == hp)
await E("__w.state='flee';__w.fadeT=0.1"); await page.wait_for_timeout(1500)
# bag
await E("Object.assign(__pb.inv(),{berry:9,fish:9,herb:9,ore:9,thread:20,ember:3,potion:2,treat:1}); document.querySelector('#skipcut')?.click()")
await page.keyboard.press('KeyI'); await page.wait_for_timeout(900); await page.click('[data-it=bomb]'); await page.wait_for_timeout(300); await page.click('[data-q="0"]'); await page.wait_for_timeout(300); await shot('bag'); ok('quick slot', await E("__pb.state().quick[0]") == 'bomb', await E("__pb.state().quick.join()"))
await page.click('[data-tab=craft]'); await page.wait_for_timeout(400); ok('no crafting away from camp', await E("[...document.querySelectorAll('[data-make]')].every(b=>b.disabled)")); await page.keyboard.press('Escape'); await page.wait_for_timeout(500)
c = await E("(()=>{const c=__pb.CAMPS[0]; __pb.player.pos.set(c.x+1.8,0,c.z+1.8); return [c.x,c.z]})()"); await page.wait_for_timeout(1200); await page.keyboard.press('KeyI'); await page.wait_for_timeout(500); await page.click('[data-tab=craft]'); await page.wait_for_timeout(400); await shot('craft')
n = await E("document.querySelectorAll('[data-make]').length")
for i in range(n): await E(f"document.querySelector('[data-make=\"{i}\"]').click()"); await page.wait_for_timeout(120)
print('  made', await E("JSON.stringify(__pb.inv())"), await E("JSON.stringify(__pb.state().gear)")); ok('gear is worn', await E("__pb.worn('gloves') || __pb.worn('boots')"))
await page.keyboard.press('Escape'); await page.wait_for_timeout(500)
v = await E("__pb.inv().ward||0"); await E("__pb.state().quick[3]='ward'; __pb.addItem('ward',1)"); await page.keyboard.press('KeyK'); await page.wait_for_timeout(700); ok('quick key uses it', await E("__pb.inv().ward") == v, await E("document.querySelector('#buffs').textContent")); await shot('hud')
# every plant and stone can be reached
print('  blocked plants:', await E("(()=>{const o=[];for(const q of __pb.pickObjs){let n=0;for(let a=0;a<8;a++)if(__pb.walkable(q.p.x+Math.cos(a*.785)*1.5,q.p.z+Math.sin(a*.785)*1.5))n++;const near=__pb.colliders().filter(c=>Math.hypot(c.x-q.p.x,c.z-q.p.z)<c.r+0.7&&!(c.x===q.p.x&&c.z===q.p.z)).length;if(n<5||near)o.push(q.p.id+':'+n+'/'+near)}return o.join(' ')})()"))
if LV:
    for i, k in ((18, 'herb'), (22, 'ember')): pass
    await E("(()=>{const q=__pb.pickObjs.find(q=>q.p.kind==='herb'); __pb.player.pos.set(q.p.x+1.7,0,q.p.z+1.2); __pb.setCamYaw(0.9)})()"); await page.wait_for_timeout(9000); await shot('herb')
print('  free spots:', await E("""(()=>{const o=[],C=__pb.colliders(),free=(x,z,s)=>{for(let a=0;a<8;a++)if(!__pb.walkable(x+Math.cos(a*.785)*1.6,z+Math.sin(a*.785)*1.6))return false;return !C.some(c=>Math.hypot(c.x-x,c.z-z)<c.r+1.2&&!(c.x===s.x&&c.z===s.z))};
for(const q of __pb.pickObjs){const p=q.p;if(free(p.x,p.z,p))continue;let f=null;for(let r=1;r<40&&!f;r+=1)for(let a=0;a<16;a++){const x=Math.round(p.x+Math.cos(a*.3927)*r),z=Math.round(p.z+Math.sin(a*.3927)*r);if(free(x,z,p)){f=[x,z];break}}o.push(p.id+' '+p.x+','+p.z+' -> '+f)}return o.join(' | ')})()"""))
