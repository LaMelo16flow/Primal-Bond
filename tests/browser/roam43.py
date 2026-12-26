# 0.43: battle strength, camp work through the real menu, partner gathers, lava lift, sea edge, saved after a reload
import json
errs=[]; page.on('pageerror',lambda e:errs.append(str(e)[:200])); E=page.evaluate
await page.set_viewport_size({'width':1920,'height':1080}); await page.evaluate("localStorage.setItem('pb_quality','min'); localStorage.setItem('pb_quality_mode','manual')"); await page.reload(); await page.wait_for_timeout(9000)
await page.click('#btn-new'); await page.click('.slot-row button'); await page.wait_for_timeout(400); await page.click('#cc-done'); await page.wait_for_timeout(500)
await E("""(()=>{const k=(s,l)=>({species:s,level:l,xp:0,hp:150,trust:5,stage:0,path:null});const s=__pb.state(); s.time=11; s.party=[k('kharnling',14),k('vaelynx',8),k('quartzback',8)]; s.flags={metMaren:true,hollowDone:true,license:true,bondCount:3,twOpen:true,twIntro:true,avOpen:true,road0:true,road1:true}; const c=__pb.CAMPS[4]; s.pos={x:c.x+1.6,z:c.z+1.6}; __pb.startPlay();})()""")
await page.wait_for_timeout(9000); await page.screenshot(path=OUT+'/r_quest.png')
async def choose(txt):
    for _ in range(12):
        b=page.locator('#dialogue .choices button').filter(has_text=txt)
        if await b.count(): await b.first.click(); await page.wait_for_timeout(700); return True
        await page.keyboard.press('Enter'); await page.wait_for_timeout(500)
    return False
await page.keyboard.press('KeyE'); await page.wait_for_timeout(700)
print('menu', await choose('Kin at work'), 'send', await choose('Send a Kin'), 'who', await choose('Quartzback')); await page.wait_for_timeout(8000)
print('job', await E("__pb.state().party.map(k=>k.job||0)")); await page.screenshot(path=OUT+'/r_camp.png')
await E("(()=>{__pb.state().party[2].workT=300})()"); await page.wait_for_timeout(1500)
await page.keyboard.press('KeyE'); await page.wait_for_timeout(700); print('take', await choose('Kin at work')); await page.screenshot(path=OUT+'/r_menu.png'); print(await choose('Take what'), json.dumps(await E("[__pb.state().inv,__pb.state().work]")))
await page.wait_for_timeout(500); await page.keyboard.press('Escape'); await page.wait_for_timeout(600); await page.screenshot(path=OUT+'/r_party.png'); await page.keyboard.press('Escape')
# partner gathers
b=await E("(()=>{const o=__pb.pickObjs[0];__pb.player.pos.set(o.p.x+4,0,o.p.z+3);return __pb.state().inv.berry})()"); await page.wait_for_timeout(9000); print('gathered', b, await E("__pb.state().inv.berry"))
# a real win
await E("(()=>{const p=__pb.player.pos;const w=__pb.spawnWild?__pb.spawnWild('vaelynx',3,p.x+3,p.z,{}):null})()"); await page.wait_for_timeout(1000)
for _ in range(30):
    if await E("__pb.state().party[0].wins||0"): break
    await page.keyboard.press('KeyE'); await page.wait_for_timeout(1500)
print('wins', json.dumps(await E("__pb.state().party.map(k=>[k.species,k.level,k.xp,k.wins||0])")))
# lava
print('lava', json.dumps(await E("""(async()=>{const A=await import('./js/ashveil.js');let L=null;for(let x=-60;x<60&&!L;x+=2)for(let z=-720;z>-870;z-=2)if([[0,0],[1,0],[-1,0],[0,1],[0,-1]].every(([a,b])=>A.inLava(x+a,z+b))){L=[x,z];break}if(!L)return null;const p=__pb.player;p.pos.set(L[0],0,L[1]);p.jy=4;p.jv=0;let lo=99,t=performance.now();while(performance.now()-t<5000){await new Promise(r=>setTimeout(r,50));lo=Math.min(lo,p.jy||0)}return [L,lo,p.jy]})()""")))
await E("(()=>{const p=__pb.player;p.jy=0;p.pos.set(396,0,-20);})()"); await page.wait_for_timeout(1000)
await page.keyboard.down('KeyD'); await page.wait_for_timeout(5000); await page.keyboard.up('KeyD'); print('edge', await E("[__pb.player.pos.x,__pb.player.pos.z,document.getElementById('toast')?.textContent]"))
await E("(()=>{const c=__pb.CAMPS[4];__pb.player.pos.set(c.x+3,0,c.z+3)})()"); await page.wait_for_timeout(9000)
for _ in range(12): await page.keyboard.press('Space'); await page.wait_for_timeout(400)
await page.keyboard.press('Escape'); await page.wait_for_timeout(500); await page.click('#menu-save'); await page.wait_for_timeout(500); await page.reload(); await page.wait_for_timeout(9000); await page.click('#btn-continue'); await page.wait_for_timeout(3000)
print('after reload', json.dumps(await E("__pb.state().party.map(k=>[k.species,k.level,k.job||0,k.wins||0])")), 'ERRORS', len(errs), errs[:3])
