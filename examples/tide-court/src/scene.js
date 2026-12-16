import * as T from 'three'
import { olive } from './olive.js'
import { studioLight } from './light.js'
import { grain, plan, seascape } from './surfaces.js'

function buildCourt(scene, twilight, duskMap) {
  const box = new T.BoxGeometry()
  const lime = grain(), oak = grain(true)
  function material(color, map = null) {
    const surface = new T.MeshLambertMaterial({ color, map })
    surface.onBeforeCompile = studioLight
    return surface
  }
  lime.repeat.set(3.5, 3.5)
  const plaster = material(0xfff6e2, lime), stone = material(0xe4d9c6, lime)
  const joint = material(0x887967), metal = material(0x39362f)
  const timber = material(0xe4b57f, oak), end = material(0xb27b51, oak)
  const copper = material(0xd88353, lime)
  const bronze = material(0x815338), paper = material(0xfff9ea)
  function mesh(geometry, surface, x, y, z) {
    const obj = new T.Mesh(geometry, surface)
    obj.position.set(x, y, z)
    obj.castShadow = obj.receiveShadow = true
    scene.add(obj)
    return obj
  }
  function block(surface, x, y, z, w, h, d) {
    const obj = mesh(box, surface, x, y, z)
    obj.scale.set(w, h, d)
    return obj
  }
  function rod(surface, from, to, radius) {
    const start = new T.Vector3(...from), finish = new T.Vector3(...to)
    const axis = finish.clone().sub(start)
    const obj = mesh(new T.CylinderGeometry(radius, radius, axis.length(), radius > .04 ? 36 : 12), surface, ...start.lerp(finish, .5))
    obj.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), axis.normalize())
    return obj
  }

  const view = mesh(new T.PlaneGeometry(60, 20), new T.MeshBasicMaterial({ map: seascape() }), 0, 1.65, -23)
  view.castShadow = false
  view.material.onBeforeCompile = shader => {
    shader.uniforms.twilight = twilight
    shader.uniforms.duskMap = { value: duskMap }
    shader.fragmentShader = 'uniform sampler2D duskMap; uniform float twilight;\n' +
      shader.fragmentShader.replace('#include <map_fragment>', `
        #include <map_fragment>
        diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(duskMap, vMapUv).rgb, twilight);
      `)
  }
  // Recessed portal. The front plane is z = 0, the inside edge is 1.8 m beyond it.
  block(plaster, -3.33, 2.8, -.9, 5.34, 5.6, 1.8)
  block(plaster, 3.8, 2.8, -.9, 4.4, 5.6, 1.8)
  block(plaster, .47, 4.25, -.9, 2.26, 2.7, 1.8)
  block(plaster, -4.4, 1.9, -4.9, .3, 3.8, 6.2)
  block(plaster, 4.4, 1.9, -4.9, .3, 3.8, 6.2)
  block(plaster, 0, 3.65, -2.35, 8.6, .3, 1.1)
  block(plaster, 0, 3.65, -6.75, 8.6, .3, 2.7)
  block(plaster, -3.1, 3.65, -4.15, 2.3, .3, 2.5)
  block(plaster, 3.1, 3.65, -4.15, 2.3, .3, 2.5)
  for (let x = -1.8; x <= 2; x += .8) block(timber, x, 3.64, -4.15, .076, .28, 2.5)

  // Projecting copper canopy with a folded leading edge and narrow standing seams.
  block(bronze, -.15, 2.94, .64, 6.3, .095, 1.28)
  block(copper, -.15, 2.995, 1.29, 6.4, .16, .055)
  block(bronze, -.15, 3.085, 1.29, 6.4, .022, .08)
  for (let x = -3; x <= 2.95; x += .46) block(copper, x, 2.89, .64, .02, .02, 1.28)
  block(copper, -.69, 1.45, .012, .075, 2.9, .042)
  block(copper, -.644, 1.115, -.895, .04, .046, 1.80).rotation.x = -.105
  block(bronze, 1.61, 1.45, .01, .04, 2.9, .04)
  block(bronze, -.655, 1.45, -1.79, .036, 2.9, .06)
  block(bronze, 1.595, 1.45, -1.79, .036, 2.9, .06)
  for (let i = 0; i < 13; i++) block(i % 2 ? timber : end, 1.556, 1.45, -.1 - i * .13, .076, 2.9, .085)
  block(joint, 0, -.12, -1.4, 12, .18, 14)
  for (let i = -4; i <= 4; i++) for (let j = -5; j <= 3; j++) {
    const tile = block(stone, i * 1.35 + .35, -.04, j * 1.5, 1.345, .08, 1.495)
    if ((i + j) % 2) tile.rotation.y = Math.PI
  }
  block(bronze, .47, .001, -.03, 2.25, .005, .04)

  // Deep ocean-facing window and a low built-in bench.
  block(plaster, 0, .24, -7.95, 8.6, .48, .55)
  block(timber, 0, .5, -7.86, 8.6, .064, .75)
  block(plaster, 0, 3.33, -7.95, 8.6, .38, .55)
  block(plaster, -3.88, 1.8, -7.95, .84, 3.6, .55)
  block(plaster, 3.88, 1.8, -7.95, .84, 3.6, .55)
  for (const x of [-3.45, -1.58, 1.56, 3.45]) block(metal, x, 1.82, -7.96, .047, 2.66, .18)
  for (const y of [.55, 3.1]) block(metal, 0, y, -7.96, 7, .05, .18)
  for (let i = 0; i < 11; i++) block(timber, 2.18 + i * .122, 1.84, -7.7, .055, 2.6, .15)

  // Trestles, layered oak top, tracing sheet and rolled drawings.
  block(timber, .18, .807, -4.28, 2.7, .077, 1.14)
  block(end, .18, .754, -4.28, 2.59, .035, 1.01)
  for (const x of [-.78, 1.14]) {
    for (const s of [-1, 1]) {
      block(timber, x, .37, -4.28 + s * .33, .115, .78, .088).rotation.x = -s * .31
    }
    block(timber, x, .22, -4.28, .105, .076, .72)
  }
  block(timber, .18, .275, -4.28, 2, .08, .075)
  block(paper, -.031, .849, -4.26, .685, .005, .508).rotation.y = -.13
  const sheet = mesh(new T.PlaneGeometry(.667, .496), material(0xffffff, plan()), -.059, .854, -4.23)
  sheet.rotation.set(-Math.PI / 2, 0, .075)
  sheet.castShadow = false
  for (const [x, z] of [[.74, -3.97], [.88, -4.04]]) {
    rod(paper, [x, .9, z], [x + .14, .9, z - .71], .052)
    rod(metal, [x, .9, z], [x - .0006, .9, z + .003], .041)
  }
  block(end, -.12, .865, -4.04, .36, .012, .014).rotation.y = .36
  // Articulated task lamp.
  const enamel = material(0xb64520)
  const rim = new T.MeshBasicMaterial({ color: 0x6a2711 })
  rod(metal, [-.64, .846, -4.38], [-.64, .882, -4.38], .153)
  rod(metal, [-.64, .88, -4.38], [-.78, 1.35, -4.38], .018)
  rod(metal, [-.59, .88, -4.38], [-.73, 1.35, -4.38], .012)
  rod(metal, [-.86, 1.31, -4.38], [-.389, 1.57, -4.38], .016)
  rod(bronze, [-.389, 1.57, -4.38], [-.339, 1.49, -4.38], .035)
  const shade = mesh(new T.CylinderGeometry(.065, .18, .17, 40), enamel, -.319, 1.45, -4.38)
  shade.rotation.set(.48, 0, .48)
  const lip = mesh(new T.CylinderGeometry(.183, .181, .014, 40), rim, -.279, 1.378, -4.415)
  lip.rotation.copy(shade.rotation)
  rod(enamel, [-.77, 1.35, -4.415], [-.77, 1.35, -4.345], .038)
  const lens = new T.MeshBasicMaterial({ color: 0x44291d })
  const diffuser = mesh(new T.CylinderGeometry(.17, .17, .008, 40), lens, -.279, 1.37, -4.419)
  diffuser.rotation.copy(shade.rotation)
  diffuser.castShadow = false
  const lamp = new T.SpotLight(0xffbf78, 0, 3, .64, .77, 2)
  lamp.position.set(-.29, 1.354, -4.38)
  lamp.target.position.set(.03, .85, -4.24)
  scene.add(lamp, lamp.target)
  // Drawing stool.
  rod(timber, [1.32, .47, -3.37], [1.32, .535, -3.37], .235)
  for (let i = 0; i < 3; i++) {
    const ang = i * Math.PI * 2 / 3
    const leg = (r, h) => [1.32 + r * Math.cos(ang), h, -3.37 + r * Math.sin(ang)]
    rod(end, leg(.217, 0), leg(.14, .47), .026)
  }
  olive(scene, mesh, material, rod)
  return { lamp, lens, rim }
}

export function createScene(canvas, { measurePose = false } = {}) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  const twilight = { value: 0 }
  const duskMap = seascape(true)
  const scene = new T.Scene()
  const { lamp, lens, rim } = buildCourt(scene, twilight, duskMap)
  scene.background = new T.Color(0xdce9ea)
  const sky = new T.HemisphereLight(0xfff9ef, 0xf6d8bc, 1.28)
  scene.add(sky)
  const daySky = sky.color.clone(), nightSky = new T.Color(0x9caee3)
  const dayGround = sky.groundColor.clone(), nightGround = new T.Color(0x7d738a)
  const dimRim = rim.color.clone(), litRim = new T.Color(0xf39850)
  const dimDiffuser = lens.color.clone(), litDiffuser = new T.Color(0xffe6bc)
  const sun = new T.DirectionalLight(0xffedcd, 3.25)
  sun.position.set(4.6, 9, -6.5)
  sun.target.position.set(0, 0, -3.5)
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: .1, far: 32 })
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = .008
  sun.shadow.bias = -.00012
  sun.shadow.radius = 3
  scene.add(sun, sun.target)
  const camera = new T.PerspectiveCamera(42, 1, .025, 55)
  let width, height
  function render(progress, lightingProgress = progress) {
    if (canvas.clientWidth !== width || canvas.clientHeight !== height) {
      width = canvas.clientWidth
      height = canvas.clientHeight
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6))
      renderer.setSize(width, height, false)
      camera.aspect = width / height
    }
    const interior = T.MathUtils.smoothstep(progress, 46, 76)
    const entrance = Math.min(progress, 46)
    camera.fov = 42 + (1 - T.MathUtils.smoothstep(entrance, 32, 36)) * 1.5 - 2 * interior
    camera.updateProjectionMatrix()
    // 40% is the exterior plane at z=0. Both aspect ratios use the same
    // axial path. A lateral shift keeps the inner edge beside the drawing.
    const narrow = T.MathUtils.smoothstep(1.4 - camera.aspect, 0, .94)
    const approach = T.MathUtils.smoothstep(40 - entrance, 0, 8)
    const passage = T.MathUtils.smoothstep(entrance, 40, 46)
    const z = .44 * (40 - entrance) + approach * 1.8 + .78 * passage
    const x = T.MathUtils.lerp(-.23 + approach * .45, -.562 + approach * .185, narrow) + passage * .34
    camera.position.set(
      T.MathUtils.lerp(x, T.MathUtils.lerp(.46, -.19, narrow), interior),
      T.MathUtils.lerp(1.56, T.MathUtils.lerp(1.65, 1.56, narrow), interior),
      T.MathUtils.lerp(z, T.MathUtils.lerp(-2.51, -1.94, narrow), interior)
    )
    const yaw = T.MathUtils.lerp(.02 - approach * .21, .095 - approach * .07, narrow)
    camera.rotation.set(
      T.MathUtils.lerp(-.106 + .1 * approach - .061 * passage, T.MathUtils.lerp(-.194, -.14, narrow), interior),
      T.MathUtils.lerp(-yaw, T.MathUtils.lerp(.16, -.032, narrow), interior), 0, 'YXZ'
    )
    const dusk = T.MathUtils.smoothstep(lightingProgress, 76, 100)
    twilight.value = dusk
    sky.color.copy(daySky).lerp(nightSky, dusk)
    sky.groundColor.copy(dayGround).lerp(nightGround, dusk)
    sky.intensity = T.MathUtils.lerp(1.28, .34, dusk)
    sun.intensity = T.MathUtils.lerp(3.25, .085, dusk)
    const glow = T.MathUtils.smoothstep(lightingProgress, 80, 97)
    lamp.intensity = glow * 2.25
    lens.color.copy(dimDiffuser).lerp(litDiffuser, glow)
    rim.color.copy(dimRim).lerp(litRim, glow)
    renderer.render(scene, camera)
    if (measurePose) {
      window.dispatchEvent(new CustomEvent('tide-pose', { detail: {
        progress, world: camera.matrixWorld.toArray(), projection: camera.projectionMatrix.toArray(),
        lampIntensity: lamp.intensity, skyMix: twilight.value,
      } }))
    }
  }
  function dispose() {
    const resources = new Set()
    scene.traverse(obj => {
      if (!obj.isMesh) return
      if (obj.isInstancedMesh) obj.dispose()
      resources.add(obj.geometry)
      if (obj.material.map) resources.add(obj.material.map)
      resources.add(obj.material)
    })
    for (const resource of resources) resource.dispose()
    duskMap.dispose()
    sun.shadow.dispose()
    renderer.dispose()
  }
  return { render, dispose }
}
