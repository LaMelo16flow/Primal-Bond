# Wins one Kin in each way with real key presses (a small bot in the page), then climbs a giant, sneaks up on one, saves and reloads. PB_ONLY=climb runs one.
import json, os
errs=[]; page.on('pageerror',lambda e:errs.append(str(e)[:300])); E=page.evaluate; only=os.environ.get('PB_ONLY')
await page.set_viewport_size({'width':960,'height':540}); await E("localStorage.setItem('pb_quality','min'); localStorage.setItem('pb_quality_mode','manual')"); await page.reload(); await page.wait_for_timeout(8000)
await E("""(()=>{const k=(s,l)=>({species:s,level:l,xp:0,hp:900,trust:5,stage:0,path:null});const s=__pb.state(); s.time=11; s.look.tripo='boy1'; s.party=[k('kharnling',14),k('umbrisk',10)]; s.inv={berry:3,potion:1,ore:0,net:1}; s.flags={metMaren:true,hollowDone:true,license:true,bondCount:3,twOpen:true,twIntro:true,avOpen:true,road0:true,road1:true,sneakHint:true}; s.pos={x:10,z:-120}; __pb.startPlay();
 window.K={d:new Set(),set(c,on){if(on===this.d.has(c))return;on?this.d.add(c):this.d.delete(c);dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code:c,bubbles:true}))},tap(c){dispatchEvent(new KeyboardEvent('keydown',{code:c}));setTimeout(()=>dispatchEvent(new KeyboardEvent('keyup',{code:c})),60)},clear(){this.d.delete('x');for(const c of [...this.d])this.set(c,false)}};
 window.go=(yaw)=>{const c=__pb.camYawV(),r=Math.PI-yaw+c;let a=yaw-(c+Math.PI);a=Math.atan2(Math.sin(a),Math.cos(a));K.set('KeyW',Math.cos(a)>0.38);K.set('KeyS',Math.cos(a)<-0.38);K.set('KeyD',Math.sin(a)<-0.38);K.set('KeyA',Math.sin(a)>0.38)};
 window.bot=()=>{if(__pb.busy()&&!__pb.taming.on){const b=document.querySelector('#dialogue .choices button');b?b.click():K.tap('Enter');return}const T=__pb.taming.on,p=__pb.player;if(!T){K.clear();return}const w=T.w,yaw=Math.atan2(w.pos.x-p.pos.x,w.pos.z-p.pos.z),d=Math.hypot(w.pos.x-p.pos.x,w.pos.z-p.pos.z);
  if(T.kind==='climb'){const b=T.b+(T.impT>0?T.imp*.2:0);K.set('KeyA',b>0.12);K.set('KeyD',b<-0.12)}
  if(T.kind==='chase'){K.set('ShiftLeft',true);go(yaw)}
  if(T.kind==='quiet'){if(T.st==='free'&&T.stT>0.35)go(yaw);else K.clear()}
  if(T.kind==='stand'){if(T.st==='charge'&&d<4&&!T.pressed)K.tap('KeyE')}
 }; setInterval(bot,40)})()"""); await page.wait_for_timeout(2500)
async def wait_end(sec):
    for i in range(int(sec*2)):
        await page.wait_for_timeout(500)
        if not await E("!!__pb.taming.on||__pb.busy()"): return round(i/2,1)
    return 'TIMEOUT '+str(await E("(()=>{const T=__pb.taming.on;return T&&[T.kind,T.st,T.k,T.left,T.t]})()"))
for sp,size,way in [('fawnroot',.9,'food'),('vaelynx',1,'chase'),('thalossk',1.1,'quiet'),('magmaw',1,'stand'),('mossgrim',1.7,'climb'),('quartzback',2.6,'climb'),('fawnroot',.65,'food')]:
    if only and way!=only: continue
    n=await E("__pb.state().party.length"); await E(f"""(()=>{{__pb.wildsList().slice().forEach(w=>__pb.removeWild(w));const p=__pb.player;p.pos.set(10,0,-120);window.W=__pb.spawnWild('{sp}',8,p.pos.x+2.5,p.pos.z-1.5,{{size:{size}}});W.hp=W.maxHp*.2;W.state='calm'}})()"""); await page.wait_for_timeout(500)
    label=await E("(()=>{const i=__pb.findInteract();return i&&i.label})()"); await E("K.tap('KeyE')"); await page.wait_for_timeout(2600); await page.screenshot(path=OUT+f'/tame_{way}_{sp}.png'); t=await wait_end(70)
    print(way,sp,size,'|',label,'|',t,'s | won',await E("__pb.state().party.length")>n, json.dumps(await E("(()=>{const k=__pb.state().party.slice(-1)[0];return [k.species,k.size,k.trust]})()"))); await page.wait_for_timeout(1500)
if not only:
    # sneaking: from behind it does not see you, in front it does
    for back in (True,False):
        await E(f"""(()=>{{__pb.wildsList().slice().forEach(w=>__pb.removeWild(w));const p=__pb.player;p.pos.set(10,0,-120);window.W=__pb.spawnWild('vaelynx',8,10,-128,{{}});W.pause=99;W.wanderTo={{x:10,z:-128.1}};W.yaw={'Math.PI' if back else '0'};K.tap('KeyZ')}})()"""); await page.wait_for_timeout(400)
        await E("window.S=setInterval(()=>{W.pause=99;go(Math.atan2(W.pos.x-__pb.player.pos.x,W.pos.z-__pb.player.pos.z))},40)"); r=None
        for _ in range(24):
            await page.wait_for_timeout(300); r=await E("[W.state,(__pb.findInteract()||{}).type,__pb.player.sneak]")
            if r[1]=='sneak' or r[0]=='aggro': break
        await page.screenshot(path=OUT+f'/sneak_{back}.png'); await E("clearInterval(S);K.clear()"); print('sneak','behind' if back else 'in front',r)
    await E("(()=>{__pb.wildsList().slice().forEach(w=>__pb.removeWild(w));__pb.engaged&&0})()")
    for g in range(7):
        print('giant',json.dumps(await E(f"""(async()=>{{const g=__pb.GIANTS[{g}],p=__pb.player;p.pos.set(g.x,0,g.z+30);await new Promise(r=>setTimeout(r,4500));const w=__pb.wildsList().find(w=>w.alpha===g.id);return [g.species,g.x|0,g.z|0,w&&[w.displayName,w.level,w.maxHp]]}})()"""))); await page.screenshot(path=OUT+f'/giant{g}.png')
print('ERRORS',len(errs),errs[:4])
