// Небо, свет и «настроения» глав: всё плавно перетекает из одного пресета в другой
import * as THREE from 'three'
import { SNOW } from './kit.js'

const BASE = {
  top: 0x0a1226, hor: 0x2a3b5e, bot: 0x1a2336,
  sunDir: [-0.4, 0.5, 0.3], sunCol: 0xaec2ff, sun: 0.9, disc: 1, discSize: 1,
  hemiSky: 0x6b80b0, hemiGnd: 0x1d2230, hemi: 0.8,
  fog: 0x17233e, near: 40, far: 300,
  glow: 0x000000, glowDir: [0, 0, -1],
  stars: 0, cloud: 0.4, exposure: 1, bloom: 0.6, snow: 0.5, wind: [1.2, 0.4], env: 0.16, snowCol: 0xdce6f2,
}

const raw = {
  almaty: { top: 0x243a6b, hor: 0xf3a35c, bot: 0x6d4a3c, sunDir: [-0.85, 0.2, -0.15], sunCol: 0xffb066, sun: 3.0, disc: 1.4, discSize: 2.4,
    hemiSky: 0x93a9d8, hemiGnd: 0x5b452f, hemi: 0.95, fog: 0xb98a77, near: 70, far: 1100, glow: 0xff7a35, glowDir: [-1, 0, -0.2], cloud: 0.34, exposure: 0.92, bloom: 0.38, snow: 0, env: 0.25 },
  defense: { top: 0x4c5a70, hor: 0xb6bfcb, bot: 0x8a929e, sunDir: [0.5, 0.45, 0.35], sunCol: 0xe6ecf6, sun: 1.5, disc: 0.25, discSize: 3,
    hemiSky: 0xc0cee4, hemiGnd: 0x646a76, hemi: 1.05, fog: 0x9ea9b8, near: 25, far: 190, cloud: 0.9, exposure: 0.9, bloom: 0.35, snow: 0.7, wind: [2.2, 0.6], env: 0.22 },
  dubosekovo: { top: 0x252d3d, hor: 0x8d7b72, bot: 0x4a4648, sunDir: [-0.6, 0.28, 0.5], sunCol: 0xffd2ae, sun: 1.3, disc: 0.3, discSize: 3,
    hemiSky: 0x9aa6bd, hemiGnd: 0x50484a, hemi: 0.95, fog: 0x6d6a6e, near: 22, far: 170, glow: 0xff5a20, glowDir: [-1, 0, -0.1], cloud: 1, exposure: 0.95, bloom: 0.65, snow: 0.9, wind: [4.2, 1.2] },
  forest: { top: 0x0b1630, hor: 0x3c4f78, bot: 0x1b2640, sunDir: [0.4, 0.6, 0.35], sunCol: 0xa9bdff, sun: 1.0, disc: 0.8,
    hemiSky: 0x6e86bf, hemiGnd: 0x222a3e, hemi: 0.95, fog: 0x233353, near: 18, far: 120, stars: 0.5, cloud: 0.4, exposure: 1.05, bloom: 0.75, snow: 0.45, wind: [0.5, 0.2] },
  village: { top: 0x141c34, hor: 0x85534a, bot: 0x2c2733, sunDir: [-0.5, 0.35, 0.6], sunCol: 0xb9c4f0, sun: 0.9, disc: 0.4,
    hemiSky: 0x7586b4, hemiGnd: 0x2f2a33, hemi: 0.95, fog: 0x3b3446, near: 25, far: 160, glow: 0xff6a2a, glowDir: [-1, 0, -0.35], stars: 0.2, cloud: 0.6, exposure: 1.05, bloom: 0.75, snow: 0.55, wind: [1.5, 0.3] },
  counter: { top: 0x253761, hor: 0xe69a73, bot: 0x5a5064, sunDir: [0.9, 0.22, 0.3], sunCol: 0xffc08c, sun: 2.3, disc: 1, discSize: 2,
    hemiSky: 0x93a8dc, hemiGnd: 0x5a4a50, hemi: 0.9, fog: 0x8d7a8a, near: 40, far: 270, glow: 0xff8c4a, glowDir: [-0.8, 0, -0.2], stars: 0.15, cloud: 0.5, exposure: 0.95, bloom: 0.7, snow: 0.35, wind: [1, 0.3] },
  map: { top: 0x05080f, hor: 0x0d1524, bot: 0x05070c, sunDir: [-0.45, 0.75, 0.35], sunCol: 0xffe3bd, sun: 2.2, disc: 0,
    hemiSky: 0x7e96c4, hemiGnd: 0x161a26, hemi: 0.7, fog: 0x070b14, near: 120, far: 330, cloud: 0, exposure: 1, bloom: 0.55, snow: 0.1, wind: [0.4, 0.1], env: 0.2 },
  ring: { top: 0x030716, hor: 0x1c2d52, bot: 0x0b1226, sunDir: [-0.35, 0.55, 0.4], sunCol: 0xaabfff, sun: 1.15, disc: 1,
    hemiSky: 0x5e77b4, hemiGnd: 0x151b2c, hemi: 1.0, fog: 0x101c37, near: 160, far: 980, glow: 0x5a1b14, glowDir: [0.2, 0, -1], stars: 1, cloud: 0.35, exposure: 1.1, bloom: 0.8, snow: 0.2, wind: [1, 0.4] },
  ladoga: { top: 0x040a19, hor: 0x2a3d63, bot: 0x111a30, sunDir: [-0.5, 0.42, -0.4], sunCol: 0xb3c6ff, sun: 1.15, disc: 1.1,
    hemiSky: 0x627cb8, hemiGnd: 0x1a2236, hemi: 0.95, fog: 0x16233f, near: 40, far: 430, glow: 0x52271c, glowDir: [0, 0, -1], stars: 0.6, cloud: 0.5, exposure: 1.08, bloom: 0.85, snow: 1, wind: [5, 1.4] },
  kirov: { top: 0x080e22, hor: 0x464266, bot: 0x161a2e, sunDir: [0.55, 0.4, 0.5], sunCol: 0xb6c2f8, sun: 1.2, disc: 0.6,
    hemiSky: 0x6e7cb0, hemiGnd: 0x201e2e, hemi: 1.0, fog: 0x262844, near: 50, far: 420, glow: 0x8a3a24, glowDir: [-0.6, 0, -0.8], stars: 0.5, cloud: 0.5, exposure: 1.08, bloom: 0.75, snow: 0.35, wind: [1.2, 0.4] },
  voice: { top: 0x0a1022, hor: 0x2e3a5c, bot: 0x151b2d, sunDir: [-0.45, 0.5, 0.55], sunCol: 0xaebdf0, sun: 0.85, disc: 0.7,
    hemiSky: 0x6679ac, hemiGnd: 0x1f2030, hemi: 0.95, fog: 0x1d2844, near: 25, far: 260, stars: 0.5, cloud: 0.5, exposure: 1.08, bloom: 0.75, snow: 0.55, wind: [0.8, 0.3] },
  sinyavino: { top: 0x090d1c, hor: 0x3d2d38, bot: 0x171520, sunDir: [0.4, 0.5, 0.55], sunCol: 0xb4bde4, sun: 0.9, disc: 0.4,
    hemiSky: 0x6d749c, hemiGnd: 0x24202a, hemi: 1.0, fog: 0x2a2431, near: 20, far: 150, glow: 0x7a2a1c, glowDir: [-1, 0, -0.5], stars: 0.35, cloud: 0.6, exposure: 1.1, bloom: 0.8, snow: 0.5, wind: [1.4, 0.4] },
  dawn: { top: 0x23335c, hor: 0xe3a18e, bot: 0x4c4a66, sunDir: [-0.75, 0.18, -0.55], sunCol: 0xffc3a4, sun: 1.9, disc: 1.2, discSize: 2,
    hemiSky: 0x9cb0e0, hemiGnd: 0x544c60, hemi: 0.95, fog: 0x8c819e, near: 22, far: 170, glow: 0xff8a6a, glowDir: [-0.7, 0, -0.6], stars: 0.2, cloud: 0.45, exposure: 0.95, bloom: 0.55, snow: 0.28, wind: [0.5, 0.2] },
  salute: { top: 0x040716, hor: 0x25335a, bot: 0x0d1328, sunDir: [0.4, 0.6, 0.45], sunCol: 0xaabdf6, sun: 0.9, disc: 0.5,
    hemiSky: 0x66799f, hemiGnd: 0x181d2c, hemi: 0.9, fog: 0x141f3b, near: 90, far: 560, stars: 0.85, cloud: 0.25, exposure: 1.05, bloom: 0.95, snow: 0.12, wind: [0.8, 0.2] },
  memory: { top: 0x040817, hor: 0x243461, bot: 0x0b1120, sunDir: [0.35, 0.55, 0.5], sunCol: 0xa8baf5, sun: 0.85, disc: 0.9,
    hemiSky: 0x5a70a8, hemiGnd: 0x1c1a22, hemi: 0.85, fog: 0x131d38, near: 60, far: 900, stars: 1, cloud: 0.2, exposure: 1.08, bloom: 0.8, snow: 0, env: 0.12 },
}

const COLORS = ['top', 'hor', 'bot', 'sunCol', 'hemiSky', 'hemiGnd', 'fog', 'glow', 'snowCol']
const VECS = ['sunDir', 'glowDir', 'wind']
const NUMS = ['sun', 'disc', 'discSize', 'hemi', 'near', 'far', 'stars', 'cloud', 'exposure', 'bloom', 'snow', 'env']

function parse(o) {
  const p = { ...BASE, ...o }
  for (const k of COLORS) p[k] = new THREE.Color(p[k])
  p.sunDir = new THREE.Vector3(...p.sunDir).normalize()
  p.glowDir = new THREE.Vector3(...p.glowDir).normalize()
  p.wind = new THREE.Vector3(p.wind[0], 0, p.wind[1])
  return p
}

export const PRESETS = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, parse(v)]))

export function clonePreset(p) {
  const o = { ...p }
  for (const k of [...COLORS, ...VECS]) o[k] = p[k].clone()
  return o
}

export function mixPreset(out, a, b, t) {
  for (const k of COLORS) out[k].copy(a[k]).lerp(b[k], t)
  for (const k of VECS) out[k].copy(a[k]).lerp(b[k], t)
  for (const k of NUMS) out[k] = a[k] + (b[k] - a[k]) * t
  out.sunDir.normalize()
  out.glowDir.normalize()
}

export function createAtmosphere(R) {
  const u = {
    uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uBot: { value: new THREE.Color() },
    uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color() },
    uDisc: { value: 1 }, uDiscSize: { value: 1 },
    uGlow: { value: new THREE.Color() }, uGlowDir: { value: new THREE.Vector3(0, 0, -1) },
    uStars: { value: 0 }, uCloud: { value: 0 }, uTime: { value: 0 },
  }
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(2000, 48, 32),
    new THREE.ShaderMaterial({
      uniforms: u,
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: /* glsl */ `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`,
      fragmentShader: /* glsl */ `
        varying vec3 vDir;
        uniform vec3 uTop, uHor, uBot, uSunDir, uSunCol, uGlow, uGlowDir;
        uniform float uDisc, uDiscSize, uStars, uCloud, uTime;
        float h21(vec2 p){ p = fract(p * vec2(234.34, 435.345)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
        float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
        float fb(vec2 p){ float s = 0.0, a = 0.5; for(int i=0;i<5;i++){ s += a*vn(p); p = p*2.03 + 17.1; a *= 0.5; } return s; }
        float h31(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        void main(){
          vec3 d = normalize(vDir);
          float y = d.y;
          vec3 col = mix(uHor, uTop, pow(clamp(y, 0.0, 1.0), 0.5));
          col = mix(col, uBot, clamp(-y * 5.0, 0.0, 1.0));
          // зарево у горизонта
          vec2 gd = normalize(uGlowDir.xz);
          float az = max(dot(normalize(d.xz + 1e-5), gd), 0.0);
          col += uGlow * pow(az, 5.0) * exp(-abs(y) * 9.0) * (0.85 + 0.15 * sin(uTime * 1.7 + d.x * 20.0));
          // звёзды
          if (uStars > 0.01 && y > 0.0) {
            vec3 q = d * 260.0; vec3 id = floor(q); float r = h31(id);
            if (r > 0.992) { float tw = 0.65 + 0.35 * sin(uTime * (1.0 + r * 3.0) + r * 90.0);
              float dd = length(fract(q) - 0.5);
              col += vec3(0.85, 0.9, 1.0) * smoothstep(0.42, 0.05, dd) * tw * uStars * smoothstep(0.02, 0.25, y) * (0.35 + (r - 0.992) * 160.0); }
          }
          // солнце или луна
          float s = max(dot(d, uSunDir), 0.0);
          col += uSunCol * (smoothstep(1.0 - 0.00022 * uDiscSize, 1.0 - 0.00012 * uDiscSize, s) * 2.2 + pow(s, 60.0) * 0.22 + pow(s, 6.0) * 0.08) * uDisc;
          // облака
          if (y > -0.02) {
            vec2 uv = d.xz / (y + 0.22);
            float c = smoothstep(0.42, 0.85, fb(uv * 1.15 + vec2(uTime * 0.006, 0.0)));
            vec3 cc = mix(uHor * 1.12 + uGlow * pow(az, 3.0) * 0.5, uTop * 0.75, clamp(y * 2.2, 0.0, 1.0));
            cc += uSunCol * pow(s, 8.0) * 0.18;
            col = mix(col, cc, c * uCloud * smoothstep(-0.02, 0.16, y));
          }
          gl_FragColor = vec4(col, 1.0);
        }`,
    }),
  )
  sky.frustumCulled = false
  sky.renderOrder = -10
  R.scene.add(sky)

  const sun = new THREE.DirectionalLight(0xffffff, 1)
  sun.castShadow = true
  const res = R.mobile ? 1024 : 2048
  sun.shadow.mapSize.set(res, res)
  const c = sun.shadow.camera
  c.left = c.bottom = -48
  c.right = c.top = 48
  c.near = 1
  c.far = 260
  sun.shadow.bias = -0.0004
  sun.shadow.normalBias = 0.05
  R.scene.add(sun, sun.target)

  const hemi = new THREE.HemisphereLight(0xffffff, 0x000000, 1)
  R.scene.add(hemi)

  const focus = new THREE.Vector3()
  const dir = new THREE.Vector3()
  return {
    sky, sun, hemi, focus,
    setShadowSize(s) {
      c.left = c.bottom = -s
      c.right = c.top = s
      c.updateProjectionMatrix()
    },
    update(p, t) {
      u.uTop.value.copy(p.top)
      u.uHor.value.copy(p.hor)
      u.uBot.value.copy(p.bot)
      u.uSunDir.value.copy(p.sunDir)
      u.uSunCol.value.copy(p.sunCol)
      u.uDisc.value = p.disc
      u.uDiscSize.value = p.discSize
      u.uGlow.value.copy(p.glow)
      u.uGlowDir.value.copy(p.glowDir)
      u.uStars.value = p.stars
      u.uCloud.value = p.cloud
      u.uTime.value = t
      sky.position.copy(R.camera.position)
      sun.color.copy(p.sunCol)
      sun.intensity = p.sun
      dir.copy(p.sunDir)
      if (dir.y < 0.28) { dir.y = 0.28; dir.normalize() }
      sun.target.position.copy(focus)
      sun.position.copy(focus).addScaledVector(dir, 120)
      hemi.color.copy(p.hemiSky)
      hemi.groundColor.copy(p.hemiGnd)
      hemi.intensity = p.hemi
      R.scene.fog.color.copy(p.fog)
      R.scene.fog.near = p.near
      R.scene.fog.far = p.far
      R.scene.environmentIntensity = p.env
      R.renderer.toneMappingExposure = p.exposure
      R.bloom.strength = p.bloom
      SNOW.value.copy(p.snowCol)
    },
  }
}
