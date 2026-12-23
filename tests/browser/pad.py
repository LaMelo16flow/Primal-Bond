# Controller: menus with the D-pad and A, walking with the left stick, camera with the right stick, buttons as keys.
page.set_default_timeout(15000)
await page.evaluate("""(() => {
  window.__fp = { connected: true, axes: [0,0,0,0], buttons: Array.from({length: 17}, () => ({ pressed: false, value: 0 })) };
  Object.defineProperty(navigator, 'getGamepads', { value: () => [window.__fp] });
  window.__keys = []; addEventListener('keydown', e => __keys.push(e.code));
})()""")
async def press(i, hold=120):
    await page.evaluate(f"__fp.buttons[{i}].pressed = true"); await page.wait_for_timeout(hold)
    await page.evaluate(f"__fp.buttons[{i}].pressed = false"); await page.wait_for_timeout(150)
foc = "(document.querySelector('.padfocus')||{}).id || (document.querySelector('.padfocus')||{}).textContent"
await page.wait_for_timeout(2500)
print('title focus on open', await page.evaluate(foc))
for k in range(6):
    if await page.evaluate("(document.querySelector('.padfocus')||{}).id") == 'btn-new': break
    await press(13)
print('focus before A', await page.evaluate(foc))
await page.screenshot(path=OUT + '/pad_title.png')
await press(0); await page.wait_for_timeout(300)
print('slot list open', await page.evaluate("document.getElementById('title').classList.contains('slots-open')"))
await press(0); await page.wait_for_timeout(500)
print('creator open', await page.evaluate("!document.getElementById('creator').classList.contains('hidden')"))
await page.evaluate("""(()=>{const s=__pb.state(); s.party=[{species:'kharnling',level:10,xp:0,hp:300,trust:5,stage:0,path:null}]; s.flags={metMaren:true,hollowDone:true,license:true}; s.pos={x:6,z:-4}; __pb.startPlay();})()""")
await page.wait_for_timeout(2500)
p0 = await page.evaluate("[__pb.player.pos.x, __pb.player.pos.z]"); y0 = await page.evaluate("__pb.camYaw")
await page.evaluate("__fp.axes[1] = -1"); await page.wait_for_timeout(1200); await page.evaluate("__fp.axes[1] = 0")
p1 = await page.evaluate("[__pb.player.pos.x, __pb.player.pos.z]")
print('stick moved hero by', round(((p1[0]-p0[0])**2 + (p1[1]-p0[1])**2) ** .5, 2), 'm')
await page.evaluate("__fp.axes[2] = 1"); await page.wait_for_timeout(700); await page.evaluate("__fp.axes[2] = 0")
print('right stick turned camera by', round(await page.evaluate("__pb.camYaw") - y0, 2))
await page.evaluate("__keys.length = 0")
for i in [2, 3, 4, 5, 1, 7]: await press(i)
print('buttons sent keys', await page.evaluate("__keys.join(' ')"))
await press(9); await page.wait_for_timeout(400)
print('Start: phase', await page.evaluate("__pb.phase"), 'menu focus', await page.evaluate(foc))
await page.screenshot(path=OUT + '/pad_menu.png')
await press(1); await page.wait_for_timeout(400)
print('B: phase', await page.evaluate("__pb.phase"))
