import * as T from 'three'
import surface from './anatomy.json'

// The CC0 MakeHuman arm is in elbow-local coordinates. Shared geometry
// contains the two flexion targets and baked cavity shading, in 10 µm units.
const geometryCache = new Map()
function geometry(part, side, female) {
  const key = part + side + female
  if (geometryCache.has(key)) return geometryCache.get(key)
  const { p, idx, ao, bend } = surface[part]
  const g = new T.BufferGeometry()
  const colors = [],
    weights = [],
    indices = [],
    uv = []
  function points(values) {
    return new T.Float32BufferAttribute(
      values.map((a, i) => {
        const taper =
          part === 'arm' && female && i % 3 !== 1
            ? 1 - 0.148 * T.MathUtils.smoothstep(p[i - (i % 3) + 1], -26000, -8000)
            : 1
        return a * 0.00001 * taper * (i % 3 === 0 ? side : 1)
      }),
      3,
    )
  }
  const pos = points(p)
  g.setAttribute('position', pos)
  g.setIndex(side === 1 ? idx : idx.slice().reverse())
  for (let i = 0; i < ao.length; i++) {
    const x = pos.getX(i) * side,
      y = pos.getY(i),
      z = pos.getZ(i)
    const w = T.MathUtils.smoothstep(y, -0.061, 0.066)
    const roll = 3 * T.MathUtils.smoothstep(-y, 0.07, 0.257)
    const segment = Math.min(2, Math.floor(roll)),
      fraction = roll - segment
    weights.push(w, (1 - w) * (1 - fraction), (1 - w) * fraction, 0)
    indices.push(0, segment + 1, segment + 2, 0)
    const hand = part === 'arm' && y < -0.252
    const shade = (ao[i] / 255) * (part === 'ear' ? 0.89 : 1 - 0.32 * T.MathUtils.smoothstep(y, 0.066, 0.151))
    const palm = hand ? 1 - T.MathUtils.smoothstep(x, -0.027, 0.009) : 0
    colors.push(shade * (1 + 0.12 * palm), shade * (0.96 + 0.26 * palm), shade * (0.96 + 0.33 * palm))
    uv.push((x + z * 0.79) * 4, y * 4)
  }
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  if (bend.length) {
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(indices, 4))
    g.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
    g.morphTargetsRelative = true
    g.morphAttributes.position = bend.map(points)
    g.morphAttributes.normal = bend.map((a) => {
      const tmp = new T.BufferGeometry()
      const delta = points(a)
      delta.array.forEach((d, i) => (delta.array[i] = pos.array[i] + d))
      tmp.setIndex(g.index)
      tmp.setAttribute('position', delta)
      tmp.computeVertexNormals()
      return tmp.attributes.normal
    })
  }
  g.computeVertexNormals()
  for (const n of g.morphAttributes.normal || [])
    n.array.forEach((v, i) => (n.array[i] = v - g.attributes.normal.array[i]))
  geometryCache.set(key, g)
  return g
}

const grain = new Uint8Array(128 * 128)
for (let i = 0; i < grain.length; i++)
  grain[i] = 128 + Math.floor(76 * Math.sin(i * 13.91 + Math.cos(i * 7.81) * 59))
const pores = new T.DataTexture(grain, 128, 128, T.RedFormat)
pores.wrapS = pores.wrapT = T.RepeatWrapping
pores.magFilter = pores.minFilter = T.LinearFilter
pores.needsUpdate = true
const complexions = new Map()
export function skinMaterial(skin) {
  if (!complexions.has(skin))
    complexions.set(
      skin,
      new T.MeshStandardMaterial({
        color: skin,
        roughness: 0.73,
        vertexColors: true,
        bumpMap: pores,
        bumpScale: 0.00032,
        emissive: new T.Color(skin).multiplyScalar(0.035),
      }),
    )
  return complexions.get(skin)
}
export function attachEar(head, side, female, skin) {
  const ear = new T.Mesh(geometry('ear', side, female), skinMaterial(skin))
  head.add(ear)
}
export function attachArm(upper, elbow, side, female, skin) {
  const sleeve = new T.SkinnedMesh(geometry('arm', side, female), skinMaterial(skin))
  sleeve.position.y = -0.3
  upper.add(sleeve)
  // Bind in upper-arm space, independent of the initial shoulder pose.
  const bind = new T.Matrix4().makeTranslation(0, -0.3, 0)
  const roll = [new T.Bone(), new T.Bone(), new T.Bone()]
  elbow.add(...roll)
  elbow.userData.roll = roll
  const bones = [upper, elbow, ...roll]
  const rig = new T.Skeleton(
    bones,
    bones.map((bone, i) => (i ? bind.clone().invert() : new T.Matrix4())),
  )
  sleeve.bind(rig, bind)
  sleeve.frustumCulled = false
  return (value) => {
    const curl = T.MathUtils.clamp(value, 0, 1)
    const weights = sleeve.morphTargetInfluences
    weights[1] = Math.max(0, (curl - 0.43) / 0.57)
    weights[0] = Math.min(curl / 0.43, 1 - weights[1])
  }
}

// Solve the two bone chain in torso space. The pole keeps each elbow
// below the shoulder while the hands follow a shared world-space point.
export function reach(actor, index, target, curl, weight = 1, wrap = 0, palm = false) {
  const { body, arms, elbows, grips } = actor.userData
  const upper = arms[index],
    lower = elbows[index],
    side = index ? 1 : -1
  const axis = body.worldToLocal(target.clone()).sub(upper.position)
  const length = T.MathUtils.clamp(axis.length(), 0.06, 0.619)
  axis.normalize()
  const pole = new T.Vector3(side * (wrap ? 2.6 : 0.38), -1, wrap ? 0.08 : -0.47)
  pole.addScaledVector(axis, -axis.dot(pole)).normalize()
  const along = (length * length + 0.3 ** 2 - 0.321 ** 2) / (2 * length)
  const elbow = axis
    .clone()
    .multiplyScalar(along)
    .addScaledVector(pole, Math.sqrt(Math.max(0, 0.09 - along * along)))
  const down = new T.Vector3(0, -1, 0)
  const q = new T.Quaternion().setFromUnitVectors(down, elbow.clone().normalize())
  const forearm = axis.multiplyScalar(length).sub(elbow).normalize().applyQuaternion(q.clone().invert())
  upper.quaternion.slerp(q, weight)
  const orientation = new T.Quaternion().setFromUnitVectors(down, forearm)
  if (palm) {
    const x = new T.Vector3(0, -1, 0).applyQuaternion(q.clone().invert())
    x.addScaledVector(forearm, -x.dot(forearm)).normalize()
    const up = forearm.clone().negate()
    const goal = new T.Quaternion().setFromRotationMatrix(
      new T.Matrix4().makeBasis(x, up, new T.Vector3().crossVectors(x, up)),
    )
    const roll = orientation.clone().invert().multiply(goal)
    lower.userData.roll.forEach((bone, i) => bone.quaternion.identity().slerp(roll, (weight * (i + 1)) / 3))
  }
  lower.quaternion.slerp(orientation, weight)
  grips[index](T.MathUtils.lerp(0.21, curl, weight))
}
