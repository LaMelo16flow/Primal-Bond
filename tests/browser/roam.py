# Free roaming: how much of the world can be reached on foot from the start, seams, and pictures of the open country.
import os
page.set_default_timeout(90000)
if os.environ.get('PB_HIGH'):
    await page.evaluate("localStorage.setItem('pb_quality','high'); localStorage.setItem('pb_quality_mode','manual')"); await page.reload(); await page.wait_for_timeout(9000)
await page.click('#btn-new'); await page.click('.slot-row button'); await page.wait_for_timeout(300)
await page.evaluate("""(()=>{const s=__pb.state(); s.party=[{species:'kharnling',level:20,xp:0,hp:300,trust:25,stage:0,path:null}]; s.flags={metMaren:true,hollowDone:true,license:true,sylvaraDone:true,road0:true,road1:true,twIntro:true,avIntro:true,twOpen:true,avOpen:true}; s.time=10; s.pos={x:6,z:-4}; __pb.startPlay();})()""")
await page.wait_for_timeout(2500)
print(await page.evaluate("""import('./js/world.js').then(W => { const S=4, key=(i,j)=>i*1000+j, seen=new Set(), q=[[1,-1]]; seen.add(key(1+200,-1+300)); let n=0;
  while (q.length) { const [i,j]=q.pop(); n++; for (const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]) { const x=(i+a)*S, z=(j+b)*S, k=key(i+a+200,j+b+300); if (seen.has(k) || x<-400||x>400||z<-880||z>90) continue; if (!W.walkable(x,z)) continue; seen.add(k); q.push([i+a,j+b]); } }
  const at=(x,z)=>seen.has(key(Math.round(x/S)+200,Math.round(z/S)+300)); let jump=0, worst=0; for (let x=-78;x<78;x+=3) for (const z of [-85,-320.3,-479.7,-700.3]) { const d=Math.abs(W.height(x,z-0.8)-W.height(x,z+0.8)); if (d>1.6) jump++; worst=Math.max(worst,d); }
  return JSON.stringify({walkable_m2:n*S*S, camps:W.CAMPS.map(c=>at(c.x,c.z)), zones:W.ZONES.map(z=>at(z.x,z.z)?1:0).join(''), seamJumps:jump, worst:+worst.toFixed(1)}); })"""), flush=True)
print('inside something solid:', await page.evaluate("""import('./js/world.js').then(W => { const bad=[], hit=(n,x,z,m=0)=>{ for (const c of __pb.world.colliders) { const d=Math.hypot(c.x-x,c.z-z); if (d<c.r-m) { bad.push(n+' by '+(c.r-d).toFixed(1)); return; } } if(!W.walkable(x,z)) bad.push(n+' in water'); };
  __pb.npcs.forEach(n=>hit('npc '+n.id,n.pos.x,n.pos.z)); __pb.npcs.forEach(n=>(n.path||[]).forEach((p,i)=>hit('path '+n.id+i,p.x,p.z))); (__pb.TOWN_ROUTE||[]).forEach((p,i)=>hit('town'+i,p.x,p.z)); W.CAMPS.forEach((c,i)=>hit('camp'+i,c.x+1.2,c.z+2)); (__pb.SPOTS||[]).forEach(s=>hit('spot '+s.id,s.x,s.z,0.3)); hit('start',W.PLACES.start.x,W.PLACES.start.z); W.PLACES.shards.forEach((c,i)=>hit('shard'+i,c.x,c.z)); __pb.BENCHES.forEach((b,i)=>b.seats.forEach(q=>hit('bench'+i,q.x,q.z,0.6))); __pb.RACES.forEach(r=>hit('race '+r.id,r.start.x,r.start.z)); __pb.DUNGEONS.forEach(d=>hit('cave '+d.id,d.ex,d.ez+3)); return bad.join(' | ')||'nothing'; })"""), flush=True)
for name, x, z, yaw in [('town', 6, -4, 0.6), ('light', -20, 26, 0.9), ('beach', 6, 31, 2.6), ('w1', 60, -178, 0.5), ('w2', -70, -140, 2.2), ('w3', 70, -590, 0.4), ('w4', 150, -440, 1.2), ('w5', -60, -330, 0.2), ('w6', 100, -230, 3.6)]:
    await page.evaluate(f"__pb.player.pos.set({x},0,{z}); __pb.setCamYaw({yaw})"); await page.wait_for_timeout(5000 if os.environ.get('PB_HIGH') else 2000)
    await page.screenshot(path=OUT + f'/roam_{name}.png')
    print(name, await page.evaluate("[__pb.phase, __pb.player.pos.x|0, __pb.player.pos.z|0].join()"), flush=True)
