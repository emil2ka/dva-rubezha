// Лёгкий крейсер «Киров»: нос смотрит в +X, ватерлиния на y = 0
import * as THREE from 'three'
import { M, Batch, box, rbox, cyl, sph, torus, extrude, glow } from '../engine/kit.js'
import { mkCanvas, canvasTex, PI, TAU } from '../engine/util.js'

function outline(L, W, k = 1) {
  const pts = []
  const half = x => {
    const u = x / (L / 2)
    if (u > 0.25) return (W / 2) * Math.max(0, 1 - Math.pow((u - 0.25) / 0.75, 1.75))
    if (u < -0.6) return (W / 2) * (1 - 0.38 * Math.pow((-u - 0.6) / 0.4, 2))
    return W / 2
  }
  const N = 40
  for (let i = 0; i <= N; i++) {
    const x = -L / 2 + (L * i) / N
    pts.push([x, half(x) * k + 0.02])
  }
  for (let i = N; i >= 0; i--) {
    const x = -L / 2 + (L * i) / N
    pts.push([x, -half(x) * k - 0.02])
  }
  return pts
}

function slab(b, pts, y, h, mat, bevel = 0.06) {
  b.put(extrude(pts, h, bevel), mat, [0, y + h / 2, 0], [PI / 2, 0, 0])
}

export function cruiser() {
  const group = new THREE.Group()
  const b = new Batch()
  const L = 58, W = 6.6
  const hull = M(0x69747f, { rough: 0.55, metal: 0.45, snow: 0.35, st: 0.85 })
  const deck = M(0x6d5c48, { rough: 0.85, snow: 0.8, st: 0.75 })
  const sup = M(0x7f8a95, { rough: 0.55, metal: 0.4, snow: 0.65, st: 0.8 })
  const dark = M(0x1b1f26, { rough: 0.45, metal: 0.65, snow: 0.35, st: 0.85 })
  const red = M(0x571a15, { rough: 0.7, metal: 0.2 })
  const win = M(0xffd9a0, { emissive: 0xffa84a, ei: 2.6 })
  slab(b, outline(L - 1, W, 0.96), -0.5, 0.75, red)
  slab(b, outline(L, W), 0.2, 2.7, hull)
  slab(b, outline(L - 0.9, W, 0.93), 2.9, 0.12, deck, 0.02)
  slab(b, outline(L * 0.55, W * 0.99, 1).map(p => [p[0] + 6, p[1]]), 2.95, 0.72, hull, 0.04)
  // леера
  const rail = outline(L - 0.4, W, 0.97)
  for (let i = 1; i < rail.length; i++) {
    const [ax, az] = rail[i - 1], [cx, cz] = rail[i]
    if (Math.hypot(cx - ax, cz - az) > 3) continue
    const lift = Math.abs((ax - 6) / (L * 0.27)) < 1 ? 0.72 : 0
    b.rod([ax, 3.65 + lift, az], [cx, 3.65 + lift, cz], 0.025, dark, 3)
    b.rod([ax, 3.0 + lift, az], [ax, 3.65 + lift, az], 0.025, dark, 3)
  }
  for (let i = 0; i < 34; i++) for (const s of [-1, 1]) b.put(cyl(0.09, 0.09, 0.05, 8), i % 7 === 3 ? win : dark, [-23 + i * 1.28, 2.1, s * (W / 2 + 0.005)], [PI / 2, 0, 0])
  // надстройка
  b.put(rbox(8, 1.7, 4.2, 0.35), sup, [7.4, 4.5, 0])
  b.put(rbox(5.2, 1.5, 3.4, 0.45), sup, [8.4, 6.05, 0])
  b.put(rbox(3.4, 1.2, 2.7, 0.55), sup, [8.9, 7.35, 0])
  for (let i = 0; i < 9; i++) b.put(box(0.24, 0.22, 0.04), i % 3 ? dark : win, [7.55 + i * 0.34, 7.55, 1.36])
  b.put(box(4.4, 0.14, 4.6), sup, [8.5, 6.85, 0])
  b.put(cyl(0.9, 0.9, 1.0, 16), sup, [8.9, 8.45, 0])
  b.put(box(0.3, 0.3, 3.4), dark, [8.9, 8.6, 0])
  // мачты
  const mast = (x, base, h, yards) => {
    b.rod([x, base, 0], [x, base + h, 0], 0.2, sup, 8, 0.09)
    for (const s of [-1.15, 1.15]) b.rod([x - 2.1, base, s], [x, base + h * 0.62, 0], 0.11, sup, 6)
    for (const [k, w] of yards) {
      b.rod([x, base + h * k, -w], [x, base + h * k, w], 0.055, dark, 4)
      for (const s of [-w, w]) b.rod([x, base + h * Math.min(1, k + 0.16), 0], [x, base + h * k, s], 0.012, dark, 3)
    }
    b.put(cyl(0.7, 0.55, 0.55, 12), sup, [x, base + h * 0.64, 0])
  }
  mast(5.5, 5.2, 11.5, [[0.8, 3], [0.93, 1.7]])
  mast(-9.4, 4.4, 10, [[0.8, 2.4]])
  // трубы
  for (const x of [1.5, -4.6]) {
    b.put(rbox(3.7, 1.2, 3.1, 0.35), sup, [x + 0.1, 4.25, 0])
    b.put(cyl(1.05, 1.15, 4.4, 24), sup, [x, 6.6, 0], [0, 0, 0.09], [1.25, 1, 0.9])
    b.put(cyl(1.1, 1.1, 0.7, 24), dark, [x - 0.22, 9, 0], [0, 0, 0.09], [1.25, 1, 0.9])
    for (const s of [-1.35, 1.35]) b.rod([x + 0.6, 4.8, s], [x + 0.2, 8.6, s * 0.75], 0.07, dark, 5)
  }
  b.put(rbox(5.4, 1.6, 3.8, 0.3), sup, [-10, 4.3, 0])
  // башни главного калибра: три по три ствола
  const turret = (x, y, dir, elev) => {
    b.push([x, y, 0], [0, dir > 0 ? 0 : PI, 0])
    b.put(cyl(1.75, 1.9, 0.5, 20), sup, [0, 0.25, 0])
    b.put(extrude([[-2.1, 0], [1.75, 0], [1.35, 1.35], [-1.9, 1.45]], 3.5, 0.22), sup, [0, 0.45, 0])
    for (const z of [-0.72, 0, 0.72]) {
      b.put(cyl(0.27, 0.27, 0.6, 10), dark, [1.75, 1.05, z], [0, 0, -PI / 2 + elev])
      b.rod([1.6, 1.02, z], [1.6 + Math.cos(elev) * 4.7, 1.02 + Math.sin(elev) * 4.7, z], 0.14, dark, 8, 0.095)
    }
    b.put(box(0.6, 0.25, 4.4), sup, [-0.9, 1.6, 0])
    b.pop()
  }
  turret(18.6, 3.02, 1, 0.17)
  turret(13.4, 3.7, 1, 0.26)
  turret(-17.5, 3.02, -1, 0.2)
  // зенитки, шлюпки, краны
  for (const [x, y] of [[-12.8, 3.1], [-22.5, 3.1], [24, 3.1], [4, 5.5], [-1.4, 3.75]]) {
    for (const s of [-1.9, 1.9]) {
      const z = x > 22 ? s * 0.4 : s
      b.put(cyl(0.45, 0.5, 0.35, 12), sup, [x, y + 0.18, z])
      b.rod([x, y + 0.5, z], [x + (x > 0 ? 1.2 : -1.2), y + 1.3, z], 0.06, dark, 5)
    }
  }
  for (const s of [-2.35, 2.35]) {
    b.put(sph(0.55, 14, 8, TAU, PI / 2, PI / 2), M(0xb8bfc6, { rough: 0.7, snow: 0.9, st: 0.8 }), [-1.5, 5.1, s], [0, 0, 0], [3.4, 1, 1])
    b.rod([-1.5, 3.7, s * 0.9], [-1.5, 4.7, s], 0.07, dark)
  }
  // якоря
  for (const s of [-1, 1]) {
    b.put(torus(0.36, 0.07, 6, 14, PI), dark, [23.6, 1.7, s * 1.35], [0, s * 0.35, PI])
    b.rod([23.6, 1.34, s * 1.38], [23.6, 2.45, s * 1.35], 0.06, dark)
  }
  // флагштоки
  b.rod([-28.2, 3, 0], [-28.9, 7.2, 0], 0.06, dark)
  b.rod([28.4, 3, 0], [28.8, 5, 0], 0.045, dark)
  b.build(group)

  // кормовой флаг ВМФ СССР
  const [c, g] = mkCanvas(384, 256)
  g.fillStyle = '#eef0f2'
  g.fillRect(0, 0, 384, 256)
  g.fillStyle = '#2456a8'
  g.fillRect(0, 200, 384, 56)
  g.fillStyle = '#c4231c'
  g.beginPath()
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU - PI / 2, r = i % 2 ? 24 : 62
    g.lineTo(120 + Math.cos(a) * r, 102 + Math.sin(a) * r)
  }
  g.fill()
  g.font = '150px serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText('☭', 268, 104)
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.1, 24, 8), new THREE.MeshStandardMaterial({ map: canvasTex(c), side: THREE.DoubleSide, roughness: 0.9, emissive: 0x181a20 }))
  const base = flag.geometry.attributes.position.array.slice()
  flag.position.set(-30.4, 6, 0)
  group.add(flag)

  const [cn, gn] = mkCanvas(512, 96)
  gn.font = '600 72px "Cormorant Garamond", serif'
  gn.fillStyle = '#e8ddc0'
  gn.textAlign = 'center'
  gn.textBaseline = 'middle'
  gn.fillText('К И Р О В', 256, 52)
  for (const s of [1, -1]) {
    const name = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 1), new THREE.MeshBasicMaterial({ map: canvasTex(cn), transparent: true }))
    name.position.set(-19.5, 1.35, s * (W / 2 + 0.04))
    name.rotation.y = s > 0 ? 0 : PI
    group.add(name)
  }
  for (const [x, y, z] of [[5.5, 17, 0], [-9.4, 14.6, 0]]) {
    const q = glow(0xff6050, 1.1, 0.8)
    q.position.set(x, y, z)
    group.add(q)
  }

  // выстрел носовых башен
  const flash = glow(0xffc070, 12, 0)
  flash.position.set(23.8, 5.2, 0)
  group.add(flash)
  const flash2 = glow(0xfff0d0, 5, 0)
  flash2.position.copy(flash.position)
  group.add(flash2)
  group.userData.flash = new THREE.Vector3(23.8, 5.2, 0)
  group.userData.update = t => {
    const p = flag.geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = base[i * 3]
      const k = (x + 1.6) / 3.2
      p.setZ(i, Math.sin(x * 2.6 + t * 6) * 0.2 * (1 - k))
    }
    p.needsUpdate = true
    const s = t % 5.2
    const f = s < 0.45 ? Math.pow(1 - s / 0.45, 2) : 0
    flash.material.opacity = f * 0.95
    flash2.material.opacity = f
    group.userData.f = f
  }
  return group
}
