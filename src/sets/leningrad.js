// Ленинград: город за Невой, кольцо блокады, Дорога жизни по Ладоге, «Киров», репродуктор, Синявино, салют
import * as THREE from 'three'
import { M, Batch, box, rbox, cyl, torus, sph, terrain, glow, pool, instances } from '../engine/kit.js'
import { noise2, fbm, smooth, lerp, rng, mkCanvas, canvasTex, TAU, PI } from '../engine/util.js'
import { createSmoke, createTracers, createBeam, createFireworks, createWaves } from '../engine/fx.js'
import { pines, birches, rocks, tufts, scatter } from '../models/nature.js'
import { person, womanWithSled } from '../models/people.js'
import { houses, isaac, peterPaul, admiralty, bridge, embankment, balloon, tram, speakerPole } from '../models/city.js'
import { cruiser } from '../models/ship.js'
import { createTruck } from '../models/truck.js'
import { sandbags, maxim, barbedWire, ammoCrate, shellCasing, hedgehog } from '../models/war.js'
import { pillbox, emberLight, lantern } from '../models/props.js'
import { groundMat, iceMat, dist, segDist } from './common.js'

const CITY = [0, -130]
export const RING_R = 172
const PILL = [262, 40]
const GIRLS = [-260, 40]

function roadTex() {
  const [c, g] = mkCanvas(256, 512)
  const r = rng(61)
  const gr = g.createLinearGradient(0, 0, 256, 0)
  gr.addColorStop(0, 'rgba(190,205,228,0)')
  gr.addColorStop(0.1, 'rgba(176,192,218,0.96)')
  gr.addColorStop(0.9, 'rgba(176,192,218,0.96)')
  gr.addColorStop(1, 'rgba(190,205,228,0)')
  g.fillStyle = gr
  g.fillRect(0, 0, 256, 512)
  for (const x of [50, 92, 164, 206]) {
    g.fillStyle = 'rgba(58,70,96,0.65)'
    g.fillRect(x - 8, 0, 16, 512)
    for (let y = 0; y < 512; y += 11) {
      g.fillStyle = `rgba(30,40,62,${0.25 + r() * 0.4})`
      g.fillRect(x - 8 + r() * 3, y, 14, 4)
    }
  }
  for (let i = 0; i < 1500; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? '40,52,78' : '235,242,255'},${r() * 0.2})`
    g.fillRect(20 + r() * 216, r() * 512, 2 + r() * 7, 2 + r() * 5)
  }
  return canvasTex(c, { repeat: [1, 18] })
}

export function buildLeningrad() {
  const group = new THREE.Group()
  const updates = []
  const n = noise2(150), n2 = noise2(260)
  const r = rng(300)

  const height = (x, z) => {
    const nat = (fbm(n, x * 0.025, z * 0.025) - 0.5) * 3.4 + 0.3
    let c
    if (z < -90) c = z < -255 ? lerp(2, nat + 2, smooth(255, 300, -z)) : 2
    else if (z < -27) c = -0.7
    else if (z < 22) c = 1.3
    else c = lerp(1.3, -0.7, smooth(22, 50, z))
    const out = smooth(140, 170, Math.abs(x))
    let h = c
    if (out > 0 && !(z > -90 && z < -27)) h = lerp(c, nat, out)
    for (const [sx, sz] of [PILL, GIRLS]) h = lerp(h, (fbm(n2, x * 0.1, z * 0.1) - 0.5) * 0.7, 1 - smooth(18, 34, dist(x, z, sx, sz)))
    return h
  }
  const craters = []
  for (let i = 0; i < 34; i++) {
    const a = r() * TAU, d = 7 + r() * 24
    craters.push([PILL[0] + Math.cos(a) * d, PILL[1] + Math.sin(a) * d, 0.8 + r() * 1.9])
  }
  const ground = (x, z) => {
    let h = height(x, z)
    for (const [cx, cz, cr] of craters) {
      const d = dist(x, z, cx, cz)
      if (d < cr * 1.4) h -= cr * 0.22 * (1 - smooth(0, cr, d))
    }
    return h
  }
  const color = (x, z, h, c) => {
    const k = fbm(n2, x * 0.06, z * 0.06)
    c.setRGB(0.55 + k * 0.24, 0.62 + k * 0.23, 0.76 + k * 0.2)
    if (Math.abs(x) < 150 && z < -90 && z > -250) c.multiplyScalar(0.55)
    if (Math.abs(x) < 150 && z > -25 && z < 12) {
      c.multiplyScalar(0.82)
      if (Math.abs(z + 17) < 0.35 + k * 0.2 || Math.abs(z + 19.2) < 0.35 + k * 0.2) c.multiplyScalar(0.45)
    }
    for (const [cx, cz, cr] of craters) {
      const d = dist(x, z, cx, cz) + (k - 0.5) * 2
      if (d < cr * 1.2) c.lerp(new THREE.Color(0.08, 0.06, 0.05), (1 - smooth(cr * 0.2, cr * 1.2, d)) * 0.9)
    }
  }
  // общий рельеф и две подробные площадки под бои
  group.add(terrain({ size: 900, seg: 340, center: [0, 30], height: (x, z) => {
    for (const [sx, sz] of [PILL, GIRLS]) if (Math.abs(x - sx) < 33 && Math.abs(z - sz) < 33) return -2.4
    return ground(x, z)
  }, color, mat: groundMat(900, { bump: 0.6 }) }))
  for (const [sx, sz] of [PILL, GIRLS]) group.add(terrain({ size: 74, seg: 150, center: [sx, sz], height: (x, z) => ground(x, z) - smooth(34.5, 37, Math.max(Math.abs(x - sx), Math.abs(z - sz))) * 1.2, color, mat: groundMat(74, { bump: 0.6 }) }))

  const neva = new THREE.Mesh(new THREE.PlaneGeometry(900, 64), iceMat(900, 64, 3))
  neva.rotation.x = -PI / 2
  neva.position.set(0, 0, -58.5)
  const lake = new THREE.Mesh(new THREE.PlaneGeometry(290, 440), iceMat(290, 440, 8))
  lake.rotation.x = -PI / 2
  lake.position.set(0, -0.04, 262)
  neva.receiveShadow = lake.receiveShadow = true
  group.add(neva, lake)

  /* ===== город ===== */
  const c = new Batch()
  const skip = (x, z, w, d) => {
    if (dist(x, z, ...CITY) > 142) return true
    if (Math.abs(x - 8) < 22 + w / 2 && z > -113 - d / 2) return true
    if (Math.abs(x - 48) < 15 + w / 2 && Math.abs(z + 134) < 14 + d / 2) return true
    if (Math.abs(x + 40) < 24 + w / 2 && z > -130 - d / 2) return true
    if (Math.abs(x - 86) < 6 + w / 2) return true
    return false
  }
  houses(c, { rows: [[-97, 7, 11], [-112, 8, 13], [-128, 7, 12], [-145, 8, 14], [-163, 7, 12], [-183, 8, 14], [-205, 7, 12], [-227, 8, 12], [-247, 7, 10]], x0: -140, x1: 140, y: 2, skip })
  houses(c, { rows: [[5, 7, 10]], x0: -136, x1: -34, y: 1.3, seed: 9 })
  houses(c, { rows: [[6, 7, 10]], x0: 62, x1: 136, y: 1.3, seed: 11 })
  isaac(c, [48, 2, -134])
  admiralty(c, [8, 2, -103])
  peterPaul(c, [-40, 2, -112])
  bridge(c, 86, -91, -26, 2.6)
  embankment(c, { x0: -150, x1: 150, z: -26.4, y: 1.3 })
  embankment(c, { x0: -150, x1: 150, z: -90.7, y: 2 })
  c.build(group, { cast: false })

  /* ===== улица на этом берегу ===== */
  const b = new Batch()
  houses(b, { rows: [[-12.5, 9.5, 10.5]], x0: 2, x1: 15, y: 1.3, seed: 33 })
  sandbags(b, [[11, 1.3, -6.6], [22.5, 1.3, -6.6]], { rows: 6, seed: 19 })
  const door = M(0x6a4a2c, { emissive: 0x8a4a14, ei: 1.2 })
  b.put(box(0.34, 1.9, 0.12), door, [23.4, 2.3, -7.4])
  speakerPole(b, [32, 1.3, -9], group)
  tram(b, [47, 1.3, -17], 0.1)
  b.rod([36, 6.9, -18.4], [60, 6.9, -17.5], 0.02, M(0x1c1e22), 3)
  womanWithSled(b, [37.2, 1.3, -4.8], -PI / 2 - 0.22)
  person(b, { p: [28.8, 1.3, -7.2], ry: PI / 2 + 0.35, coat: 'coatG', hat: 'scarf', scarf: 0x4a4a58, gun: null, bag: false })
  person(b, { p: [29.7, 1.3, -5.6], ry: PI * 0.72, coat: 'coat', hat: 'ushanka', gun: 'rifle' })
  person(b, { p: [29, 1.3, -4.9], ry: PI * 0.7, s: 0.66, coat: 'coatG', hat: 'ushanka', gun: null, bag: false })
  person(b, { p: [50, 1.3, -9.5], ry: -PI / 2, coat: 'coatG', hat: 'scarf', scarf: 0x5a3030, gun: null, pose: 'march', bag: false })
  hedgehog(b, [43, 1.3, -23], 0.6)
  hedgehog(b, [53, 1.3, -22], 1.7)
  for (const [x, z] of [[20, -20], [45, -3], [57, -11]]) {
    b.put(cyl(0.09, 0.14, 4.4, 8), M(0x23262c, { rough: 0.5, metal: 0.6, snow: 0.5, st: 0.8 }), [x, 3.5, z])
    b.put(rbox(0.42, 0.5, 0.42, 0.08), M(0x2a3240, { rough: 0.2, metal: 0.6, snow: 0.8, st: 0.7 }), [x, 5.9, z])
  }
  rocks(group, scatter({ n: 110, x: [6, 62], z: [-25, 6], keep: (x, z) => Math.abs(z + 9) > 3, height: () => 1.28, seed: 44, s: [0.12, 0.65], sink: 0.1 }), { color: 0xc4d0e2 })

  /* ликующие на набережной */
  for (let i = 0; i < 34; i++) {
    const x = -6 + r() * 40, z = -24.8 + r() * 12
    const w = r() < 0.42
    person(b, { p: [x, 1.3, z], ry: PI + (r() - 0.5) * 0.8, s: r() < 0.15 ? 0.68 : 1, coat: r() < 0.5 ? 'coat' : 'coatG', hat: w ? 'scarf' : 'ushanka', scarf: r() < 0.5 ? 0x6a2f2c : 0x34405a, pose: r() < 0.6 ? 'cheer' : r() < 0.5 ? 'wave' : 'stand', gun: !w && r() < 0.3 ? 'rifle' : null, bag: false })
  }
  /* моряки на льду у крейсера */
  for (const [x, z, ry] of [[-51.4, -31, -2.4], [-53, -29.8, -2.1], [-49.6, -33.4, -2.7], [-60, -33, -1.8]]) person(b, { p: [x, 0, z], ry, coat: 'coatG', hat: 'ushanka', pose: 'march' })

  /* ===== крейсер «Киров» ===== */
  const ship = cruiser()
  ship.position.set(-72, 0, -56)
  group.add(ship)
  updates.push(ship.userData.update)
  const crew = new Batch()
  for (const [x, y, z, ry] of [[-22, 3.02, 2.2, 0.2], [-21, 3.02, 1.8, -0.4], [-24, 3.02, 2.1, 0.6], [22.5, 3.02, 1.1, 1.4], [-14, 3.02, 2.7, 0], [1, 3.72, 2.8, 0.3], [2, 3.72, 2.6, -0.2]])
    person(crew, { p: [x, y, z], ry, s: 0.62, coat: 'coatG', hat: 'ushanka' })
  crew.build(ship)
  const shipSmoke = createSmoke({ s: 0.9, n: 40, color: 0x4a4658, opacity: 0.4, rise: 13, drift: [-10, -2] })
  shipSmoke.position.set(-76.8, 9.3, -56)
  const gunSmoke = createSmoke({ s: 0.8, n: 30, color: 0x8a7c80, opacity: 0.38, rise: 4, drift: [8, 3] })
  gunSmoke.position.set(-48, 4.6, -55.5)
  group.add(shipSmoke, gunSmoke)

  /* аэростаты и прожекторы */
  const balloons = [[-62, 62, -150], [26, 78, -190], [98, 55, -122], [-118, 70, -96], [140, 82, -210]].map((p, i) => {
    const o = balloon()
    o.position.set(...p)
    o.rotation.y = 0.4 + i * 0.1
    group.add(o)
    return { o, y: p[1], i }
  })
  const beams = [[-98, 3, -152, 0.2], [-22, 3, -196, -0.3], [62, 3, -178, 0.35], [124, 3, -112, -0.15]].map(([x, y, z, base], i) => {
    const m = createBeam({ len: 270, r: 10, color: 0x9fbcff, power: 0.3 })
    m.position.set(x, y, z)
    group.add(m)
    return { m, base, i }
  })
  updates.push(t => {
    balloons.forEach(b => (b.o.position.y = b.y + Math.sin(t * 0.3 + b.i * 2) * 1.4))
    beams.forEach(({ m, base, i }) => {
      m.rotation.z = base + Math.sin(t * (0.13 + i * 0.025) + i * 2.1) * 0.42
      m.rotation.x = Math.sin(t * (0.09 + i * 0.02) + i) * 0.24
    })
  })
  for (const [x, z] of [[108, -196], [-126, -190]]) {
    const s = createSmoke({ s: 3.2, n: 40, color: 0x2a1d22, opacity: 0.55, rise: 14, drift: [4, 1] })
    s.position.set(x, 8, z)
    const g = glow(0xff5a20, 34, 0.4)
    g.position.set(x, 9, z)
    group.add(s, g)
  }

  /* ===== Дорога жизни ===== */
  const rt = roadTex()
  const road = new THREE.Mesh(new THREE.PlaneGeometry(12.5, 400), new THREE.MeshStandardMaterial({ map: rt, transparent: true, roughness: 0.7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }))
  road.rotation.x = -PI / 2
  road.position.set(0, 0.015, 246)
  road.receiveShadow = true
  group.add(road)
  const banks = []
  for (let z = 48; z < 440; z += 1.15) for (const s of [-1, 1]) banks.push({ p: [s * (6.5 + r() * 0.9), 0.02, z + r()], r: [0, r() * 6, 0], s: [0.45 + r() * 0.75, 0.35 + r() * 0.6, 0.45 + r() * 0.8] })
  rocks(group, banks.filter(o => dist(o.p[0], o.p[2], 8, 137) > 6), { color: 0xc6d4ea })
  rocks(group, scatter({ n: 420, x: [-90, 90], z: [50, 320], keep: (x, z) => Math.abs(x) > 11 && dist(x, z, 11.5, 158) > 9, height: () => 0, seed: 50, s: [0.15, 1.2], sink: 0.15 }), { color: 0x9fb8dc })
  for (let z = 60, i = 0; z < 330; z += 11, i++) for (const s of [-1, 1]) {
    const x = s * 8.4
    b.rod([x, 0, z], [x + s * 0.12, 2.1, z], 0.045, M(0x4a3626, { rough: 1 }))
    b.put(box(0.62, 0.36, 0.025), M(0xb8241a, { emissive: 0x4a0a06, ei: 1 }), [x + 0.4, 1.9, z], [0, 0.15, -0.08])
    if ((i + (s > 0 ? 0 : 1)) % 3 === 0) {
      lantern(b, [x - s * 0.5, 0.35, z + 0.6], group)
      b.put(cyl(0.22, 0.28, 0.35, 10), M(0x4a4c52, { rough: 0.7, metal: 0.4 }), [x - s * 0.5, 0.17, z + 0.6])
      const q = pool(0xff9c40, 4.5, 4.5, 0.4)
      q.position.set(x - s * 0.5, 0.06, z + 0.6)
      group.add(q)
    }
  }
  const lanes = []
  for (let i = 0; i < 7; i++) {
    const toCity = i < 4
    const t = createTruck({ cargo: toCity ? 'sacks' : 'tarp', lights: true, seed: i + 2 })
    t.rotation.y = toCity ? PI : 0
    group.add(t)
    lanes.push({ t, toCity, x: toCity ? 2.75 : -2.75, off: toCity ? i * 57 : (i - 4) * 74 + 20 })
  }
  const SPAN = 228, Z0 = 62
  updates.push(t => {
    for (const l of lanes) {
      const d = t * (l.toCity ? 5.2 : 4.4) + l.off
      const k = d % SPAN
      l.t.position.set(l.x + Math.sin(d * 0.045) * 0.25, 0.02, l.toCity ? Z0 + SPAN - k : Z0 + k)
      l.t.userData.drive(t, d)
    }
  })
  const stopped = createTruck({ cargo: 'sacks', lights: true, seed: 20 })
  stopped.position.set(10.6, 0.02, 134.5)
  stopped.rotation.y = -0.42
  group.add(stopped)
  for (const [x, z, ry, pose] of [[6.3, 140.6, 0.55, 'stand'], [7.4, 141.9, -0.25, 'wave'], [5.2, 141.8, 0.85, 'stand']]) person(b, { p: [x, 0.02, z], ry, coat: 'coat', hat: 'ushanka', pose, gun: null, bag: false })
  for (const [x, z] of [[8.8, 141.3], [9.4, 140.4], [9.1, 142.2]]) b.put(rbox(0.8, 0.32, 0.56, 0.14), M(0xb3a278, { rough: 1, snow: 0.55, st: 0.75 }), [x, 0.18, z], [0, x, 0])

  /* ===== Синявинские высоты ===== */
  pillbox(b, [254, ground(254, 34), 34], 0.62)
  const stand = (x, z, o) => person(b, { p: [x, ground(x, z), z], ...o })
  const face = (x, z) => Math.atan2(254 - x, 34 - z)
  stand(258.2, 39.4, { ry: face(258.2, 39.4), pose: 'run', hat: 'ushanka', s: 1.05 })
  stand(265.4, 45.6, { ry: face(265.4, 45.6), pose: 'prone', hat: 'ushanka', coat: 'coatW', scope: true, bag: false })
  stand(265.8, 51.2, { ry: face(265.8, 51.2) + 0.2, pose: 'kneel', hat: 'helmet' })
  maxim(b, [250.3, ground(250.3, 40.8), 40.8], face(250.3, 40.8) - 0.4)
  stand(250.2, 41.9, { ry: face(250.2, 41.9) - 0.4, pose: 'kneel', hat: 'ushanka', gun: null, bag: false })
  stand(267.3, 38.4, { ry: face(267.3, 38.4), pose: 'aim', hat: 'helmet' })
  stand(263.2, 33.4, { ry: face(263.2, 33.4) - 0.1, pose: 'kneel', hat: 'ushanka' })
  stand(264.3, 34.4, { ry: face(264.3, 34.4), pose: 'kneel', hat: 'helmet', coat: 'coatW' })
  for (let i = 0; i < 9; i++) {
    const x = 270 + r() * 12, z = 34 + r() * 22
    if (segDist(x, z, 272, 58, 257, 39) < 3.5) continue
    stand(x, z, { ry: face(x, z), pose: r() < 0.5 ? 'run' : 'kneel', hat: r() < 0.5 ? 'ushanka' : 'helmet', coat: r() < 0.5 ? 'coatW' : 'coat' })
  }
  barbedWire(b, [244, 47], [253.5, 43.5], ground, 21)
  barbedWire(b, [262, 40], [270, 29], ground, 22)
  for (let i = 0; i < 30; i++) {
    const a = r() * TAU, d = 9 + r() * 22
    const x = PILL[0] + Math.cos(a) * d, z = PILL[1] + Math.sin(a) * d
    if (segDist(x, z, 272, 58, 256, 37) < 4) continue
    const h = 0.8 + r() * 3.4, y = ground(x, z)
    const bark = M(0x1e1713, { rough: 1, snow: 0.5, st: 0.75 })
    b.rod([x, y - 0.2, z], [x + (r() - 0.5) * 0.5, y + h, z + (r() - 0.5) * 0.5], 0.2, bark, 7, 0.1)
    b.rod([x, y + h * 0.7, z], [x + (r() - 0.5) * 1.8, y + h * 0.9 + r(), z + (r() - 0.5) * 1.8], 0.06, bark, 5, 0.01)
  }
  for (let i = 0; i < 6; i++) ammoCrate(b, [265 + r() * 7, 0.02, 45 + r() * 8], r() * 3)
  for (let i = 0; i < 30; i++) shellCasing(b, [250 + r() * 20, 0.05, 40 + r() * 14], r() * 6)
  const mz = glow(0xffd080, 2.6, 0)
  mz.position.set(255.6, 1.12, 36.3)
  group.add(mz)
  const mzLight = { p: [255.9, 1.4, 36.8], color: 0xffb860, i: 0, d: 12 }
  const flares = [[246, 17, 22, 0xff4030, 0], [276, 19, 8, 0x6affa0, 6.5]].map(([x, y, z, col, off]) => {
    const g = glow(col, 4.5, 1)
    const core = glow(0xffffff, 0.9, 1)
    group.add(g, core)
    return { g, core, x, y, z, off, light: { p: [x, y, z], color: col, i: 300, d: 55 } }
  })
  updates.push(t => {
    const burst = t % 2.3 < 0.9
    const f = burst ? (Math.sin(t * 74) > 0 ? 1 : 0.1) : 0
    mz.material.opacity = f
    mzLight.i = f * 55
    for (const fl of flares) {
      const k = ((t + fl.off) % 13) / 13
      const y = fl.y - k * 10
      const x = fl.x + k * 4
      fl.g.position.set(x, y, fl.z)
      fl.core.position.copy(fl.g.position)
      const a = smooth(0, 0.05, k) * (1 - smooth(0.8, 1, k))
      fl.g.material.opacity = a * (0.8 + Math.sin(t * 31) * 0.15)
      fl.core.material.opacity = a
      fl.light.p = [x, y, fl.z]
      fl.light.i = a * 260
    }
  })
  const tr = createTracers({ from: [255.6, 1.12, 36.4], to: [272, 1.3, 50], n: 9, color: 0xff8040, spread: [0.3, 0.5, 0.3], seed: 61, speed: 55 })
  tr.userData.update(0)
  group.add(tr)
  updates.push(tr.userData.update)
  for (const p of [[257.4, 40.3], [266.5, 46.6], [266.7, 51.9], [249.2, 42.7], [268.2, 39.2], [263.8, 35.2]]) updates.push(emberLight(group, [p[0], ground(...p), p[1]]))

  /* ===== Алия и Маншук ===== */
  const gs = (x, z, o) => person(b, { p: [x, ground(x, z), z], ...o })
  maxim(b, [-257.4, ground(-257.4, 43), 43], -2.25)
  gs(-256.55, 43.7, { ry: -2.25, pose: 'kneel', hat: 'ushanka', coat: 'coat', gun: null, bag: false })
  ammoCrate(b, [-258.4, ground(-258.4, 44), 44], -0.7)
  gs(-255.4, 39.4, { ry: -2.15, pose: 'kneel', hat: 'ushanka', coat: 'coatW', scope: true, bag: false })
  updates.push(emberLight(group, [-258.8, ground(-258.8, 44.8), 44.8]))
  updates.push(emberLight(group, [-254.2, ground(-254.2, 39.8), 39.8]))
  for (let i = 0; i < 7; i++) {
    const x = -272 + r() * 9, z = 24 + r() * 12
    gs(x, z, { ry: -2.2 + (r() - 0.5) * 0.5, pose: r() < 0.5 ? 'run' : 'march', coat: r() < 0.6 ? 'coatW' : 'coat', hat: 'ushanka' })
  }
  b.build(group)
  const gk = (x, z) => segDist(x, z, -248, 55, -262, 39) > 4.6 && dist(x, z, ...GIRLS) > 6
  birches(group, [
    ...scatter({ n: 95, x: [-292, -228], z: [6, 44], keep: gk, height: ground, seed: 71 }),
    ...scatter({ n: 35, x: [-292, -262], z: [44, 70], keep: gk, height: ground, seed: 72 }),
  ])
  tufts(group, scatter({ n: 340, x: [-274, -244], z: [28, 56], height: ground, seed: 73, s: [0.4, 0.8] }), 0x8a7458)
  tufts(group, scatter({ n: 260, x: [244, 280], z: [28, 58], height: ground, seed: 74, s: [0.4, 0.8] }), 0x6a5a44)

  /* леса за кольцом */
  const keep = (x, z) => {
    if (dist(x, z, ...CITY) < 188) return false
    if (Math.abs(x) < 148 && z > 20) return false
    if (z > -93 && z < -24) return false
    if (dist(x, z, ...PILL) < 24 || dist(x, z, ...GIRLS) < 38) return false
    if (segDist(x, z, 272, 58, 256, 37) < 7) return false
    return true
  }
  pines(group, scatter({ n: 1100, x: [-420, 420], z: [-400, 400], keep, height, seed: 80, s: [0.9, 1.7] }))
  pines(group, [
    ...scatter({ n: 150, x: [222, 304], z: [-6, 28], keep: (x, z) => dist(x, z, ...PILL) > 17, height: ground, seed: 81 }),
    ...scatter({ n: 60, x: [226, 244], z: [28, 70], height: ground, seed: 82 }),
    ...scatter({ n: 50, x: [284, 304], z: [28, 70], height: ground, seed: 83 }),
    ...scatter({ n: 130, x: [-320, -222], z: [-20, 8], height: ground, seed: 84 }),
    ...scatter({ n: 60, x: [-322, -294], z: [8, 66], height: ground, seed: 85 }),
  ])

  /* ===== кольцо блокады ===== */
  const ring = new THREE.Group()
  ring.position.set(CITY[0], 5, CITY[1])
  const SEG = 40
  const segs = Array.from({ length: SEG }, (_, i) => {
    const g = new THREE.Group()
    const core = new THREE.Mesh(torus(RING_R, 1.15, 8, 14, (TAU / SEG) * 0.86), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 0.34, 0.16), transparent: true, depthWrite: false, fog: false }))
    const halo = new THREE.Mesh(torus(RING_R, 5.5, 8, 14, (TAU / SEG) * 0.86), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.9, 0.08, 0.04), transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }))
    for (const m of [core, halo]) {
      m.rotation.x = PI / 2
      g.add(m)
    }
    const spin = new THREE.Group()
    spin.rotation.y = (i / SEG) * TAU
    spin.add(g)
    ring.add(spin)
    const mid = (TAU / SEG) * 0.43
    return { g, core, halo, i, k: r(), dir: new THREE.Vector3(Math.cos(mid), 0, Math.sin(mid)) }
  })
  group.add(ring)
  let broken = 0
  const setRing = (t, k) => {
    for (const s of segs) {
      const q = Math.max(0, Math.min(1, k * 1.5 - s.k * 0.5))
      s.g.position.copy(s.dir).multiplyScalar(q * q * (38 + s.k * 60))
      s.g.position.y = q * (6 + s.k * 46)
      s.g.rotation.z = q * (s.k - 0.5) * 0.9
      const pulse = 0.78 + 0.22 * Math.sin(t * 2.4 - s.i * 0.47)
      s.core.material.opacity = (1 - q) * pulse
      s.core.material.color.setRGB(3.4 + q * 2, 0.34 + q * 2.6, 0.16 + q * 1.2)
      s.halo.material.opacity = (1 - q) * 0.17 * pulse
    }
  }
  const pillars = new THREE.Group()
  for (const [x, z] of [[150, -196], [146, -62]]) {
    const beam = createBeam({ len: 62, r: 4.4, color: 0xffc060, power: 0.8 })
    beam.position.set(x, 0, z)
    const g = glow(0xffc060, 20, 0.85, false)
    g.position.set(x, 4, z)
    pillars.add(beam, g)
  }
  group.add(pillars)

  /* ===== репродуктор: волны голоса ===== */
  const waves = createWaves({})
  waves.position.set(34.2, 7.5, -9)
  group.add(waves)
  updates.push(waves.userData.update)

  /* ===== салют ===== */
  const flash = { p: [-6, 34, -62], color: 0xffd080, i: 0, d: 260 }
  const fw = createFireworks({
    center: [-20, 58, -152], area: [150, 30, 56], bursts: 13,
    onBurst: col => {
      flash.color = new THREE.Color(col[0] / 3.2, col[1] / 3.2, col[2] / 3.2)
      flash.i = 5200
      api.onBang?.()
    },
  })
  group.add(fw)

  const kirovFlash = { p: [-47, 6.4, -55], color: 0xffb468, i: 0, d: 48 }
  const lights = [
    { p: [8.6, 1.6, 140.2], color: 0xffc882, i: 34, d: 15 },
    { p: [-7.9, 1.4, 137], color: 0xff9c40, i: 16, d: 11, flicker: 0.12 },
    { p: [7.9, 1.4, 117], color: 0xff9c40, i: 16, d: 11, flicker: 0.12 },
    { p: [2.5, 1.8, 112], color: 0xffd09a, i: 26, d: 16 },
    kirovFlash,
    { p: [-64, 8.4, -50.5], color: 0xffb46a, i: 55, d: 18 },
    { p: [-87, 6.4, -50], color: 0xffa860, i: 30, d: 16 },
    { p: [33.8, 6.6, -7.6], color: 0xffd096, i: 30, d: 13 },
    { p: [23.6, 2.6, -6.4], color: 0xffa050, i: 20, d: 11, flicker: 0.07 },
    { p: [44, 4.2, -13.6], color: 0x8aa8e0, i: 26, d: 14 },
    mzLight, flares[0].light, flares[1].light,
    { p: [257.4, 0.7, 40.3], color: 0xff9438, i: 7, d: 7, flicker: 0.1 },
    { p: [266.5, 0.7, 46.6], color: 0xff9438, i: 7, d: 7, flicker: 0.1 },
    { p: [-258.8, 0.7, 44.8], color: 0xff9438, i: 10, d: 8, flicker: 0.1 },
    { p: [-254.2, 0.7, 39.8], color: 0xff9438, i: 10, d: 8, flicker: 0.1 },
    flash,
  ]

  const api = {
    group,
    lights,
    height,
    onBang: null,
    // state: id главы и фаза салюта/разрыва кольца
    update(t, dt, id, st) {
      updates.forEach(f => f(t))
      kirovFlash.i = (ship.userData.f || 0) * 600
      gunSmoke.visible = (t % 5.2) < 3.4
      const isRing = id === 'ring', isEnd = id === 'victory'
      pillars.visible = isRing
      broken = isEnd ? Math.min(1, st.since / 3.4) : 0
      ring.visible = isRing || (isEnd && broken < 1)
      if (ring.visible) setRing(t, isEnd ? Math.max(0, (st.since - 0.9) / 2.5) : 0)
      waves.visible = id === 'zhambyl'
      beams.forEach(({ m }) => (m.visible = id !== 'sinyavino' && id !== 'girls'))
      const live = isEnd && st.since > 3.2
      fw.visible = isEnd
      fw.userData.update(t, live)
      flash.i *= Math.exp(-dt * 2.6)
      if (!isEnd) flash.i = 0
    },
  }
  return api
}
