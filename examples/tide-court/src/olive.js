import * as T from 'three'
import { randomSequence } from './surfaces.js'

// A small, asymmetrical crown. Batch the twigs and leaves as two draw calls.
export function olive(scene, mesh, material, rod) {
  const x = 2.44, z = -5.65
  const clay = material(0xb67853)
  const profile = [[0, 0], [.21, 0], [.29, .41], [.3, .46], [.28, .48], [.25, .48], [.246, .42]]
  mesh(new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), 40), clay, x, 0, z)
  rod(material(0x413426), [x, .4, z], [x, .425, z], .255)
  const random = randomSequence(71)
  const leaves = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshLambertMaterial(), 1360)
  const branches = new T.InstancedMesh(new T.CylinderGeometry(.72, 1, 1, 6), material(0x553b27), 100)
  const transform = new T.Object3D()
  const up = new T.Vector3(0, 1, 0)
  let branch = 0, leaf = 0
  function twig(a, b, radius) {
    const delta = b.clone().sub(a)
    transform.position.copy(a).lerp(b, .5)
    transform.scale.set(radius, delta.length() + radius, radius)
    transform.quaternion.setFromUnitVectors(up, delta.normalize())
    transform.updateMatrix()
    branches.setMatrixAt(branch++, transform.matrix)
  }
  const trunk = new T.Vector3(x, .41, z)
  const fork = new T.Vector3(x - .11, 1.03, z)
  twig(trunk, fork, .047)
  const green = new T.Color()
  for (let i = 0; i < 8; i++) {
    const angle = 2.4 * i
    const radius = .64 - i * .06
    const tip = new T.Vector3(x + Math.cos(angle) * radius - .22, 1.32 + .124 * i, z + Math.sin(angle) * radius)
    twig(fork, tip, .021)
    for (let j = 0; j < 10; j++) {
      const start = tip.clone().lerp(fork, random() * .32)
      const end = tip.clone().add(new T.Vector3(random() - .5, random() * .58, random() - .5))
      twig(start, end, .006)
      for (let k = 0; k < 17; k++) {
        transform.position.copy(start).lerp(end, .3 + random() * .75)
        transform.position.x += .17 * (random() - .5)
        transform.position.z += .17 * (random() - .5)
        transform.rotation.set(random() * 2, random() * 4, random() * 3)
        transform.scale.set(.026, .073 + random() * .055, .008)
        transform.updateMatrix()
        leaves.setMatrixAt(leaf, transform.matrix)
        leaves.setColorAt(leaf++, green.setHSL(.19 + random() * .05, .24, .08 + random() * .21))
      }
    }
  }
  for (const [object, count] of [[leaves, leaf], [branches, branch]]) {
    object.count = count
    object.castShadow = object.receiveShadow = true
    scene.add(object)
  }
}
