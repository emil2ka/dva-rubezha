// Штабная карта подступов к Москве. 1 единица ≈ 4 км, север — −Z
import * as THREE from 'three'
import { M, Batch, box, rbox, cyl, torus, sph, extrude, glow, pool } from '../engine/kit.js'
import { noise2, fbm, smooth, rng, mkCanvas, canvasTex, TAU, PI } from '../engine/util.js'
import { kremlin } from '../models/props.js'
import { pines } from '../models/nature.js'
import { segDist } from './common.js'

const SIZE = 124
export const MAP = {
  moscow: [0, 0], volok: [-25.8, -7.8], mozh: [-25.2, 6.8], maly: [-18.4, 20.8], aleksin: [-8.5, 35], tula: [0.4, 43],
  klin: [-13.8, -16], kalinin: [-26, -31], kaluga: [-21.8, 34.5], serp: [-3, 23], kolomna: [17.5, 14.5], dmitrov: [-3, -16.5], ryazan: [42, 28],
}

const RIVERS = [
  [[-62, -40], [-44, -36], [-27, -31.5], [-12, -28], [-2, -28.5], [8, -33], [24, -38], [44, -34], [62, -40]],
  [[-40, 4], [-27, 8], [-16, 4], [-8, 3], [-2.5, 2.4], [1.6, 3], [5, 6.5], [10, 10], [17.5, 14.5], [24, 18]],
  [[-48, 52], [-33, 42], [-22, 36], [-14, 33], [-8.5, 34], [-6, 28], [-3, 23.5], [6, 20], [17.5, 15.5], [27, 22], [42, 27], [62, 32]],
  [[2, -28], [-1, -17], [-2.6, -8], [-2, -2], [1.6, 3]],
]
const ROADS = ['volok', 'mozh', 'maly', 'serp', 'klin', 'dmitrov', 'kolomna']
const LINKS = [['klin', 'kalinin'], ['serp', 'tula'], ['maly', 'kaluga'], ['kolomna', 'ryazan'], ['serp', 'aleksin']]

function drawMap() {
  const N = 2048
  const [c, g] = mkCanvas(N)
  const px = x => ((x + SIZE / 2) / SIZE) * N
  const n = noise2(404)
  const S = 512
  const [sc, sg] = mkCanvas(S)
  const img = sg.createImageData(S, S)
  const H = new Float32Array(S * S)
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) H[y * S + x] = fbm(n, x / 78, y / 78, 5)
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const h = H[y * S + x]
    const lv = Math.floor(h * 26)
    const edge = x < S - 1 && y < S - 1 && (Math.floor(H[y * S + x + 1] * 26) !== lv || Math.floor(H[(y + 1) * S + x] * 26) !== lv)
    const forest = fbm(n, x / 23 + 60, y / 23, 4) > 0.55
    let R = 38 + h * 26, G = 47 + h * 30, B = 62 + h * 34
    if (forest) { R -= 8; G += 2; B -= 12 }
    if (edge) { R += 26; G += 26; B += 24 }
    const i = (y * S + x) * 4
    img.data[i] = R
    img.data[i + 1] = G
    img.data[i + 2] = B
    img.data[i + 3] = 255
  }
  sg.putImageData(img, 0, 0)
  g.drawImage(sc, 0, 0, N, N)
  g.strokeStyle = 'rgba(180,195,220,0.10)'
  g.lineWidth = 2
  for (let i = 0; i <= SIZE; i += 12.4) {
    g.beginPath(); g.moveTo(px(i - SIZE / 2), 0); g.lineTo(px(i - SIZE / 2), N); g.stroke()
    g.beginPath(); g.moveTo(0, px(i - SIZE / 2)); g.lineTo(N, px(i - SIZE / 2)); g.stroke()
  }
  const line = (pts, w, col, dash = []) => {
    g.strokeStyle = col
    g.lineWidth = w
    g.lineCap = g.lineJoin = 'round'
    g.setLineDash(dash)
    g.beginPath()
    g.moveTo(px(pts[0][0]), px(pts[0][1]))
    for (let i = 1; i < pts.length - 1; i++) g.quadraticCurveTo(px(pts[i][0]), px(pts[i][1]), px((pts[i][0] + pts[i + 1][0]) / 2), px((pts[i][1] + pts[i + 1][1]) / 2))
    g.lineTo(px(pts.at(-1)[0]), px(pts.at(-1)[1]))
    g.stroke()
    g.setLineDash([])
  }
  RIVERS.forEach((rv, i) => {
    line(rv, i === 3 ? 6 : 15, 'rgba(20,40,70,0.9)')
    line(rv, i === 3 ? 3 : 8, '#4f7fb4')
  })
  const road = (a, b) => {
    const p = MAP[a], q = MAP[b]
    const m = [(p[0] + q[0]) / 2 + (q[1] - p[1]) * 0.06, (p[1] + q[1]) / 2 - (q[0] - p[0]) * 0.06]
    line([p, m, q], 8, 'rgba(10,12,18,0.8)')
    line([p, m, q], 3.5, '#d8bd86')
  }
  ROADS.forEach(k => road('moscow', k))
  LINKS.forEach(([a, b]) => road(a, b))
  const label = (k, text, dx = 1.2, dy = -0.2, size = 34, col = '#d9deea') => {
    const [x, z] = MAP[k]
    g.fillStyle = '#0d111b'
    g.beginPath(); g.arc(px(x), px(z), 10, 0, TAU); g.fill()
    g.fillStyle = '#efe6cf'
    g.beginPath(); g.arc(px(x), px(z), 6, 0, TAU); g.fill()
    g.font = `500 ${size}px "PT Mono", monospace`
    g.textAlign = dx < 0 ? 'right' : 'left'
    g.textBaseline = 'middle'
    g.lineWidth = 7
    g.strokeStyle = 'rgba(10,14,22,0.85)'
    g.strokeText(text, px(x + dx), px(z + dy))
    g.fillStyle = col
    g.fillText(text, px(x + dx), px(z + dy))
  }
  label('klin', 'Клин', -1.2)
  label('kalinin', 'Калинин', -1.2, 1.8)
  label('mozh', 'Можайск', -1.2, 2)
  label('serp', 'Серпухов', 1.2, -1)
  label('kaluga', 'Калуга', -1.2, 1.6)
  label('kolomna', 'Коломна', 1.2, -1.2)
  label('dmitrov', 'Дмитров', 1.2, -0.6)
  label('ryazan', 'Рязань', 1.2, -1.2)
  label('volok', 'Волоколамск', -1.4, -2.1)
  label('maly', 'Малоярославец', -1.4, 1)
  label('aleksin', 'Алексин', -1.4, -1.2)
  label('tula', 'Тула', 1.4, 1)
  g.save()
  g.translate(px(-44), px(24))
  g.rotate(-1.25)
  g.font = 'italic 500 62px "Cormorant Garamond", serif'
  g.fillStyle = 'rgba(255,190,170,0.55)'
  g.textAlign = 'center'
  g.fillText('группа армий «Центр»', 0, 0)
  g.restore()
  g.font = 'italic 500 34px "Cormorant Garamond", serif'
  g.fillStyle = 'rgba(150,190,235,0.85)'
  g.fillText('р. Ока', px(8), px(23))
  g.fillText('р. Волга', px(20), px(-40))
  return canvasTex(c, { aniso: 16 })
}

function arrow(from, to, width) {
  const dx = to[0] - from[0], dz = to[1] - from[1]
  const len = Math.hypot(dx, dz)
  const bend = len * 0.14
  const pts = []
  const N = 22
  const at = t => {
    const o = Math.sin(t * PI) * bend
    return [from[0] + dx * t - (dz / len) * o, from[1] + dz * t + (dx / len) * o]
  }
  const L = [], R = []
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * 0.78
    const p = at(t), q = at(t + 0.01)
    const l = Math.hypot(q[0] - p[0], q[1] - p[1])
    const nx = -(q[1] - p[1]) / l, nz = (q[0] - p[0]) / l
    const w = width * (0.35 + 0.65 * (i / N)) * 0.5
    L.push([p[0] + nx * w, p[1] + nz * w])
    R.push([p[0] - nx * w, p[1] - nz * w])
  }
  const p = at(0.78), tip = at(1)
  const l = Math.hypot(tip[0] - p[0], tip[1] - p[1])
  const nx = -(tip[1] - p[1]) / l, nz = (tip[0] - p[0]) / l
  pts.push(...L, [p[0] + nx * width * 1.1, p[1] + nz * width * 1.1], tip, [p[0] - nx * width * 1.1, p[1] - nz * width * 1.1], ...R.reverse())
  const g = extrude(pts.map(([x, z]) => [x, -z]), 0.5, 0.08)
  g.rotateX(-PI / 2)
  return g
}

export function buildMap() {
  const group = new THREE.Group()
  const updates = []
  const n = noise2(12)
  const relief = (x, z) => {
    const flatM = smooth(5, 12, Math.hypot(x, z))
    return Math.max(0, fbm(n, x * 0.055, z * 0.055, 5) - 0.42) * 6.5 * flatM
  }
  const geo = new THREE.PlaneGeometry(SIZE, SIZE, 220, 220)
  geo.rotateX(-PI / 2)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) p.setY(i, relief(p.getX(i), p.getZ(i)))
  geo.computeVertexNormals()
  const tex = drawMap()
  const land = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.13, envMapIntensity: 0.4 }))
  land.receiveShadow = true
  group.add(land)

  const b = new Batch()
  const wood = M(0x35231a, { rough: 0.55, metal: 0.1 })
  const brass = M(0xb08a48, { rough: 0.32, metal: 0.9 })
  for (const s of [-1, 1]) {
    b.put(rbox(SIZE + 8, 3.4, 4, 0.6), wood, [0, -0.4, s * (SIZE / 2 + 2)])
    b.put(rbox(4, 3.4, SIZE, 0.6), wood, [s * (SIZE / 2 + 2), -0.4, 0])
    b.put(box(SIZE, 0.25, 0.35), brass, [0, 1.25, s * (SIZE / 2 + 0.3)])
    b.put(box(0.35, 0.25, SIZE), brass, [s * (SIZE / 2 + 0.3), 1.25, 0])
  }
  kremlin(b, [0, 0.05, -0.3], 0.92)
  // кварталы Москвы
  const r = rng(55)
  for (let i = 0; i < 190; i++) {
    const a = r() * TAU, d = 4.6 + r() * 4.4
    const x = Math.cos(a) * d, z = Math.sin(a) * d
    const h = 0.25 + r() * 0.75 * (1 - (d - 4) / 7)
    b.put(box(0.35 + r() * 0.6, h, 0.35 + r() * 0.6), M(r() < 0.5 ? 0x8d8377 : 0x6f7684, { rough: 0.9, snow: 0.8, st: 0.7 }), [x, relief(x, z) + h / 2, z], [0, -a, 0])
  }
  // рубеж обороны
  const gold = M(0xe8b45a, { emissive: 0xc07a1c, ei: 1.4, rough: 0.4, metal: 0.4 })
  const arc = [[-9, -19.5], [-17, -15], [-23, -8], [-22, 0.5], [-21.5, 7], [-18, 13], [-15.5, 19], [-11, 25], [-8, 32.5], [-3.5, 40], [2.5, 41]]
  for (let i = 1; i < arc.length; i++) {
    const [ax, az] = arc[i - 1], [cx, cz] = arc[i]
    const len = Math.hypot(cx - ax, cz - az)
    const k = Math.floor(len / 1.7)
    for (let j = 0; j < k; j++) {
      const t = (j + 0.5) / k
      const x = ax + (cx - ax) * t, z = az + (cz - az) * t
      b.put(rbox(1.15, 0.34, 0.42, 0.12), gold, [x, relief(x, z) + 0.38, z], [0, Math.atan2(-(cz - az), cx - ax), 0])
    }
  }
  b.build(group)

  const woods = []
  for (let i = 0; i < 1500 && woods.length < 620; i++) {
    const x = -58 + r() * 116, z = -58 + r() * 116
    if (Math.hypot(x, z) < 11) continue
    if (fbm(n, x * 0.09 + 40, z * 0.09, 4) < 0.52) continue
    if (RIVERS.some(rv => rv.some((q, k) => k && segDist(x, z, ...rv[k - 1], ...q) < 1.6))) continue
    if (Object.values(MAP).some(q => Math.hypot(x - q[0], z - q[1]) < 4)) continue
    woods.push({ p: [x, relief(x, z) - 0.05, z], r: [0, r() * 6, 0], s: 0.13 + r() * 0.09 })
  }
  pines(group, woods, { color: 0x1c2e2a })

  // стрелы наступления вермахта
  const red = new THREE.MeshStandardMaterial({ color: 0x5a1612, emissive: 0xa0241a, emissiveIntensity: 0.9, roughness: 0.5 })
  const arrows = [
    [[-35, -29], [-15, -16.5], 3], [[-50, -9], [-28.5, -8.4], 3.4], [[-52, 10], [-27.5, 7.2], 3.4],
    [[-43, 27], [-21, 21.4], 3], [[-31, 47], [-5.5, 42.5], 3],
  ].map(([a, c, w], i) => {
    const m = new THREE.Mesh(arrow(a, c, w), red.clone())
    m.position.y = 1.5
    m.castShadow = true
    group.add(m)
    return { m, i, dir: new THREE.Vector2(c[0] - a[0], c[1] - a[1]).normalize() }
  })
  updates.push(t => {
    for (const a of arrows) {
      const k = Math.sin(t * 1.6 - a.i * 0.7)
      a.m.position.x = a.dir.x * k * 0.55
      a.m.position.z = a.dir.y * k * 0.55
      a.m.material.emissiveIntensity = 0.65 + k * 0.35
    }
  })

  // флажки казахстанских дивизий
  const flags = [['316', MAP.volok, [2.6, 1.2]], ['312', MAP.maly, [2.8, -0.6]], ['238', MAP.aleksin, [3.2, 1.6]]]
  const rings = []
  for (const [num, [x, z], [ox, oz]] of flags) {
    const fx = x + ox, fz = z + oz, y = relief(fx, fz)
    const fb = new Batch()
    fb.put(cyl(1.15, 1.3, 0.4, 28), brass, [fx, y + 0.2, fz])
    fb.put(cyl(0.12, 0.12, 6.4, 10), brass, [fx, y + 3.4, fz])
    fb.put(sph(0.28, 12, 10), brass, [fx, y + 6.75, fz])
    fb.build(group)
    const [c, g] = mkCanvas(384, 240)
    g.fillStyle = '#b61f16'
    g.beginPath(); g.moveTo(0, 0); g.lineTo(384, 0); g.lineTo(320, 120); g.lineTo(384, 240); g.lineTo(0, 240); g.fill()
    g.strokeStyle = '#f0c56a'; g.lineWidth = 12; g.strokeRect(16, 16, 270, 208)
    g.fillStyle = '#ffe3a8'
    g.font = '600 150px "Cormorant Garamond", serif'
    g.textAlign = 'center'; g.textBaseline = 'middle'
    g.fillText(num, 150, 128)
    const t = canvasTex(c)
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 2.8, 20, 6), new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.42, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }))
    flag.position.set(fx + 2.35, y + 5.1, fz)
    group.add(flag)
    const base = flag.geometry.attributes.position.array.slice()
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.9, 2.15, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.6, 0.5), transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }))
    ring.rotation.x = -PI / 2
    ring.position.set(fx, y + 0.5, fz)
    group.add(ring)
    rings.push(ring)
    const q = pool(0xffb454, 9, 9, 0.5)
    q.position.set(fx, y + 0.55, fz)
    group.add(q)
    updates.push(tm => {
      const a = flag.geometry.attributes.position
      for (let i = 0; i < a.count; i++) {
        const u = base[i * 3] + 2.25
        a.setZ(i, Math.sin(u * 1.9 - tm * 4.5 + fx) * 0.11 * u)
      }
      a.needsUpdate = true
    })
  }
  updates.push(t => rings.forEach((m, i) => {
    const k = (t * 0.45 + i * 0.33) % 1
    m.scale.setScalar(0.7 + k * 1.1)
    m.material.opacity = (1 - k) * 0.9
  }))
  const heart = glow(0xffc470, 19, 0.28)
  heart.position.set(0, 3, 0)
  group.add(heart)

  const lights = [
    { p: [2, 11, 6], color: 0xffc682, i: 280, d: 42 },
    { p: [-23, 7, -7], color: 0xffa04a, i: 45, d: 15 },
    { p: [-16, 7, 20], color: 0xffa04a, i: 45, d: 15 },
    { p: [-5, 7, 37], color: 0xffa04a, i: 45, d: 15 },
    { p: [-42, 9, 6], color: 0xd0321e, i: 170, d: 36 },
  ]
  return { group, lights, height: relief, update: t => updates.forEach(f => f(t)) }
}
