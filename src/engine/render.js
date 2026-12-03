import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

// Киношный цветокор: холодные тени, тёплые огни, виньетка и зерно плёнки
const GRADE = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uVig: { value: 0.42 }, uGrain: { value: 0.035 } },
  vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse; uniform float uTime, uVig, uGrain; varying vec2 vUv;
    float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    void main(){
      vec2 p = vUv - 0.5;
      float ca = dot(p, p) * 0.0035;
      vec3 col = vec3(texture2D(tDiffuse, vUv - p * ca).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv + p * ca).b);
      float l = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(col, col * vec3(0.84, 0.94, 1.08) + vec3(0.002, 0.006, 0.014), (1.0 - smoothstep(0.0, 0.45, l)) * 0.6);
      col = mix(col, col * vec3(1.06, 1.0, 0.9), smoothstep(0.35, 1.0, l) * 0.7);
      col = mix(vec3(l), col, 0.94);
      col = mix(col, col * col * (3.0 - 2.0 * col), 0.22);
      float v = smoothstep(0.98, 0.28, length(p * vec2(1.0, 1.08)));
      col *= mix(1.0 - uVig, 1.0, v);
      col += (hash(vUv * 937.0 + fract(uTime * 7.13)) - 0.5) * uGrain;
      gl_FragColor = vec4(col, 1.0);
    }`,
}

export function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.outputColorSpace = THREE.SRGBColorSpace

  const scene = new THREE.Scene()
  scene.fog = new THREE.Fog(0x000000, 40, 300)
  const camera = new THREE.PerspectiveCamera(40, 1, 0.3, 4000)

  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environmentIntensity = 0.2

  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 })
  const composer = new EffectComposer(renderer, rt)
  composer.addPass(new RenderPass(scene, camera))
  const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.6, 0.6, 0.86)
  composer.addPass(bloom)
  composer.addPass(new OutputPass())
  const grade = new ShaderPass(GRADE)
  composer.addPass(grade)

  const mobile = matchMedia('(pointer: coarse)').matches
  const api = {
    renderer, scene, camera, composer, bloom,
    mobile,
    budget: mobile ? 1.4e6 : 2.8e6,
    view: { x: 0, y: 0 },
    pixelRatio: 1,
    resize() {
      const w = window.innerWidth, h = window.innerHeight
      const dpr = Math.max(0.55, Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(api.budget / (w * h))))
      api.pixelRatio = dpr
      renderer.setPixelRatio(dpr)
      renderer.setSize(w, h, false)
      composer.setPixelRatio(dpr)
      composer.setSize(w, h)
      camera.aspect = w / h
      api.applyView()
    },
    applyView() {
      const w = window.innerWidth, h = window.innerHeight
      if (api.view.x || api.view.y) camera.setViewOffset(w, h, -w * api.view.x, h * api.view.y, w, h)
      else camera.clearViewOffset()
      camera.updateProjectionMatrix()
    },
    render(t) {
      grade.uniforms.uTime.value = t % 60
      composer.render()
    },
  }
  window.addEventListener('resize', api.resize)
  api.resize()
  return api
}
