# Invisible walls: solids with nothing drawn there, and open ground where walking is refused. Writes walls.png (map)
import json
await page.wait_for_timeout(12000)
await page.evaluate("(()=>{const s=__pb.state(); s.party=[{species:'kharnling',level:12,xp:0,hp:900,trust:5,stage:0,path:null}]; s.flags={metMaren:true,hollowDone:true,license:true,twOpen:true,twIntro:true,avOpen:true,road0:true}; s.pos={x:6,z:-4}; __pb.startPlay();})()"); await page.wait_for_timeout(4000)
R = await page.evaluate("""async()=>{
 const T=await import('three'),W=await import('./js/world.js'); const H=W.height,C=0.4,key=(x,z)=>(Math.floor(x/C)+4000)*10000+Math.floor(z/C)+5000, occ=new Set(); const v=new T.Vector3(),m=new T.Matrix4();
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(); let tris=0;
 const tri=()=>{ const lo=Math.min(a.y,b.y,c.y),hi=Math.max(a.y,b.y,c.y),g=H((a.x+b.x+c.x)/3,(a.z+b.z+c.z)/3); if(hi<g+0.25||lo>g+1.9)return; const L=Math.max(a.distanceTo(b),b.distanceTo(c),a.distanceTo(c)),n=Math.min(40,Math.ceil(L/0.3)); tris++;
  for(let i=0;i<=n;i++)for(let j=0;j<=n-i;j++){const u=i/n,w=j/n,q=1-u-w; const y=a.y*q+b.y*u+c.y*w; const x=a.x*q+b.x*u+c.x*w,z=a.z*q+b.z*u+c.z*w,gy=H(x,z); if(y>gy+0.25&&y<gy+1.9)occ.add(key(x,z));} };
 __pb.scene.updateMatrixWorld(true);
 __pb.scene.traverse(o=>{ if(!o.isMesh||o.isSprite||!o.geometry||!o.geometry.attributes.position)return; if(o.material&&o.material.transparent&&o.material.opacity<0.3)return; const G=o.geometry; if(!G.boundingSphere)G.computeBoundingSphere(); if(G.boundingSphere.radius>250)return; let p=o,sk=false;while(p){if(p===__pb.player.obj||(__pb.comp&&p===__pb.comp.obj))sk=true;p=p.parent} if(sk)return;
  const P=G.attributes.position,I=G.index,N=I?I.count:P.count; if(o.isInstancedMesh&&N/3*o.count>4e6)return; const cnt=o.isInstancedMesh?o.count:1; if(o.isInstancedMesh&&o.count>1500)return;
  for(let k=0;k<cnt;k++){ if(o.isInstancedMesh){o.getMatrixAt(k,m);m.premultiply(o.matrixWorld)}else m.copy(o.matrixWorld); for(let i=0;i<N;i+=3){a.fromBufferAttribute(P,I?I.getX(i):i).applyMatrix4(m);b.fromBufferAttribute(P,I?I.getX(i+1):i+1).applyMatrix4(m);c.fromBufferAttribute(P,I?I.getX(i+2):i+2).applyMatrix4(m);tri()} } });
 const cols=__pb.colliders(),bad=[]; for(const k of cols){ let inside=0,all=0,far=0; for(let x=k.x-k.r;x<=k.x+k.r;x+=C)for(let z=k.z-k.r;z<=k.z+k.r;z+=C){const d=Math.hypot(x-k.x,z-k.z);if(d>k.r)continue;all++;let hit=false;for(const[dx,dz]of[[0,0],[C,0],[-C,0],[0,C],[0,-C]])if(occ.has(key(x+dx,z+dz)))hit=true;if(hit){inside++;far=Math.max(far,d)}}
  if(!inside)bad.push(['EMPTY',+k.x.toFixed(1),+k.z.toFixed(1),+k.r.toFixed(2)]); else if(far<k.r-0.7)bad.push(['TOO BIG',+k.x.toFixed(1),+k.z.toFixed(1),+k.r.toFixed(2),+far.toFixed(2)]); }
 // refused open ground
 const st=4,rows=[]; let refused=[]; for(let z=60;z>=-960;z-=st){let r='';for(let x=-420;x<=420;x+=st){const w=W.walkable(x,z),e=__pb.canWalkZ?__pb.canWalkZ(x,z):true;r+=w?(e?'.':'X'):(W.height(x,z)<=W.WATER_Y+0.15?'~':'L');if(w&&!e)refused.push([x,z])}rows.push(r)}
 return {tris,occ:occ.size,cols:cols.length,bad,rows,refused:refused.length,ex:refused.filter((_,i)=>i%Math.ceil(refused.length/20||1)==0)} }""")
print({k: R[k] for k in ('tris','occ','cols','refused','ex')}); print(len(R['bad']), json.dumps(R['bad'])[:3500])
json.dump(R, open(OUT + '/walls.json', 'w'))
