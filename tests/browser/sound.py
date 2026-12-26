# Recorded sounds: all files load, each place has its music and nature, fights and items play the right file, nothing is too loud
await page.add_init_script("""(()=>{window.__meter={peak:0,clip:0};window.__log=[];const C=AudioNode.prototype.connect;AudioNode.prototype.connect=function(d,...a){
 if(d===this.context.destination&&!this.__m){this.__m=1;const an=this.context.createAnalyser();an.fftSize=2048;C.call(this,an);const b=new Float32Array(2048);setInterval(()=>{an.getFloatTimeDomainData(b);let p=0;for(const v of b)p=Math.max(p,Math.abs(v));__meter.peak=Math.max(__meter.peak,p);if(p>1)__meter.clip++;},40);} return C.call(this,d,...a)};
 const S=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...a){__log.push(this.buffer?+this.buffer.duration.toFixed(2):0);return S.apply(this,a)}})()""")
await page.reload(); await page.wait_for_timeout(12000); E = page.evaluate
await page.mouse.click(5, 5)
await E("(()=>{const s=__pb.state(); s.party=[{species:'kharnling',level:12,xp:0,hp:900,trust:5,stage:0,path:null}]; s.flags={metMaren:true,hollowDone:true,license:true,fightHint:true,road0:true,twOpen:true,twIntro:true,avOpen:true}; s.items={potion:3,bomb:3,net:3,berry:5}; s.pos={x:6,z:-4}; s.time=11; __pb.startPlay(); __pb.SFX.start()})()"); await page.wait_for_timeout(6000)
ST = "JSON.stringify(__pb.SFX.state())"
async def at(name, js, ms=5000):
    await E("__meter.peak=0; __meter.clip=0; __log.length=0"); await E(js); await page.wait_for_timeout(ms); print(name.ljust(16), await E(ST), 'peak %.2f clip %d' % (await E("__meter.peak"), await E("__meter.clip")), flush=True)
go = lambda x, z, t=11: f"(()=>{{document.querySelector('#skipcut')?.click(); __pb.state().time={t}; __pb.player.pos.set({x},0,{z})}})()"
await at('town day', go(6, -4)); await at('town night', go(6, -4, 23)); await at('forest day', go(0, -330), 9000); await at('ashveil', go(10, -760), 9000); await at('coast again', go(20, -60), 9000)
FOE = "(()=>{const p=__pb.player.pos,w=window.__w=__pb.wilds.filter(w=>!w.passive&&!w.boss&&w.state!=='flee').sort((a,b)=>Math.hypot(a.pos.x-p.x,a.pos.z-p.z)-Math.hypot(b.pos.x-p.x,b.pos.z-p.z))[0]; w.maxHp=w.hp=900; w.pos.set(p.x,0,p.z-4); __pb.engage(w)})()"
await at('fight', FOE, 9000); print('   sounds started:', await E("__log.length"))
await at('hero + bomb', "(()=>{__pb.heroStrike(); setTimeout(()=>__pb.heroStrike(true),900)})()", 3000)
await at('boss', "(()=>{__w.boss=true; __w.hp=900})()", 5000); await E("(()=>{__w.boss=false; __w.state='wander'; __pb.player.pos.set(6,0,-4)})()")
for i in (0, 1): await at(f'cave {i}', f"__pb.enterCave(__pb.DUNGEONS[{i}])", 8000)
await E("__pb.leaveCave ? __pb.leaveCave() : 0")
await at('everything', "(()=>{for(const n of ['crit','slam','bomb','awaken','roar','quest','bigshot']) __pb.SFX.play(n)})()", 3000)
print('muted', await E("(()=>{__pb.SFX.setMuted(true); return 1})()")); await page.wait_for_timeout(700); await E("__meter.peak=0"); await page.wait_for_timeout(800); print('peak while muted %.3f' % await E("__meter.peak"))
