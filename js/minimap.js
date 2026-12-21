// Primal Bond — round minimap (top right): land, water, ash, roads, camps, the next goal and you.
// The whole world is painted once at the start; each update only copies the part around you.
const PX = 4;                       // metres per map pixel in the painted world
const X0 = -420, X1 = 420, Z0 = -900, Z1 = 130;
let world = null, view = null, ctx = null, size = 132;
export function initMinimap(height, waterY, isAsh, isRoad) {
  const W = (X1 - X0) / PX | 0, H = (Z1 - Z0) / PX | 0;
  world = document.createElement('canvas'); world.width = W; world.height = H;
  const g = world.getContext('2d'), img = g.createImageData(W, H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = X0 + i * PX, z = Z0 + j * PX, h = height(x, z), k = (i + j * W) * 4;
    let c;
    if (h < waterY) c = h < waterY - 2 ? [38, 110, 170] : [70, 160, 205];          // deep and shallow water
    else if (isRoad(x, z)) c = [186, 156, 108];
    else if (isAsh(z)) c = [90, 70, 66];
    else if (h < waterY + 0.5) c = [226, 208, 156];                                // sand
    else { const s = Math.min(1, h / 9); c = [92 + s * 40, 160 - s * 20, 80 + s * 20]; }   // grass, paler uphill
    img.data[k] = c[0]; img.data[k + 1] = c[1]; img.data[k + 2] = c[2]; img.data[k + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  view = document.createElement('canvas'); view.id = 'minimap'; view.width = view.height = size; document.body.appendChild(view);
  ctx = view.getContext('2d');
}
// px, pz: you; yaw: camera turn (the map turns so up is where the camera looks); marks: [{x, z, color, r}]
export function drawMinimap(px, pz, camYaw, faceYaw, marks, show) {
  if (!ctx) return; view.style.display = show ? '' : 'none'; if (!show) return;
  const R = size / 2, range = 90;                    // metres from the centre to the edge
  ctx.save(); ctx.clearRect(0, 0, size, size);
  ctx.beginPath(); ctx.arc(R, R, R - 2, 0, 7); ctx.clip();
  ctx.translate(R, R); ctx.rotate(camYaw); const sc = R / range;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(world, (px - X0) / PX - range / PX, (pz - Z0) / PX - range / PX, 2 * range / PX, 2 * range / PX, -R, -R, 2 * R, 2 * R);
  for (const m of marks) {
    const dx = (m.x - px) * sc, dz = (m.z - pz) * sc, d = Math.hypot(dx, dz), lim = R - 7, k = d > lim ? lim / d : 1;
    ctx.beginPath(); ctx.arc(dx * k, dz * k, m.r || 3.5, 0, 7); ctx.fillStyle = m.color; ctx.fill();
    ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(20,14,30,.8)'; ctx.stroke();
  }
  ctx.rotate(-camYaw);
  // you: an arrow pointing where you face
  ctx.rotate(camYaw - faceYaw + Math.PI); ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(5.5, 6); ctx.lineTo(0, 3); ctx.lineTo(-5.5, 6); ctx.closePath();
  ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#1a1020'; ctx.stroke();
  ctx.restore();
  ctx.beginPath(); ctx.arc(R, R, R - 2, 0, 7); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,240,210,.85)'; ctx.stroke();
}
