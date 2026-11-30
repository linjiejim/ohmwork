import { Color, ConeGeometry, Curve, CylinderGeometry, Group, InstancedMesh, Matrix4, MeshLambertMaterial, Quaternion, TubeGeometry, Vector3, type Material } from "three"

/*
 * Pieces the 3D scenes share: lit materials in a data colour, lines thick enough to read (WebGL lines are
 * always one device pixel), and arrows for vectors and fields. Imported only by lazily loaded scenes.
 */

/** A lit material for solid parts. Colour it with `paint`. */
export function shaded() {
  return new MeshLambertMaterial()
}

/**
 * Give a lit material a colour. A little self-light keeps dark colours (the light theme's data colours)
 * from going muddy on the side away from the light.
 */
export function paint(material: MeshLambertMaterial, color: Color, glow = 0.25) {
  material.color.copy(color)
  material.emissive.copy(color).multiplyScalar(glow)
}

/** A polyline as a three.js curve, for a tube that follows it point by point. */
export class Polyline extends Curve<Vector3> {
  points: Vector3[]
  constructor(points: Vector3[]) {
    super()
    this.points = points
  }
  getPoint(t: number, target = new Vector3()) {
    const n = this.points.length
    if (n < 2) return target.copy(this.points[0] ?? target)
    const f = Math.max(0, Math.min(1, t)) * (n - 1)
    const i = Math.min(n - 2, Math.floor(f))
    return target.lerpVectors(this.points[i], this.points[i + 1], f - i)
  }
}

/** A line of the given radius through the points: one sample per point, so corners stay where they are. */
export function tube(points: Vector3[], radius: number, radial = 6) {
  return new TubeGeometry(new Polyline(points), Math.max(1, points.length - 1), radius, radial, false)
}

const UP = new Vector3(0, 1, 0)

/**
 * Up to `count` arrows sharing one material, drawn as two instanced meshes (shafts and heads), so a whole
 * field of them costs two draw calls and can be moved every frame. Call `set` for each arrow, then `commit`.
 */
export class Arrows {
  readonly group = new Group()
  private shafts: InstancedMesh
  private heads: InstancedMesh
  private head: number
  private m = new Matrix4()
  private q = new Quaternion()
  private dir = new Vector3()
  private pos = new Vector3()
  private scale = new Vector3()

  constructor(count: number, material: Material, { radius = 0.012, head = 0.08, headRadius = 0.035 } = {}) {
    const shaft = new CylinderGeometry(radius, radius, 1, 8)
    shaft.translate(0, 0.5, 0)
    const cone = new ConeGeometry(headRadius, head, 12)
    cone.translate(0, head / 2, 0)
    this.head = head
    this.shafts = new InstancedMesh(shaft, material, count)
    this.heads = new InstancedMesh(cone, material, count)
    // the arrows move every frame: skip culling rather than recompute bounds each time
    this.shafts.frustumCulled = this.heads.frustumCulled = false
    this.group.add(this.shafts, this.heads)
    for (let i = 0; i < count; i++) this.hide(i)
  }

  /** Arrow `i` from `from` along `vector`. Shorter than its head, the whole arrow shrinks; zero length hides it. */
  set(i: number, from: Vector3, vector: Vector3) {
    const len = vector.length()
    if (!(len > 1e-4)) return this.hide(i)
    this.dir.copy(vector).divideScalar(len)
    this.q.setFromUnitVectors(UP, this.dir)
    const k = Math.min(1, len / this.head)
    const shaft = Math.max(1e-4, len - this.head * k)
    this.shafts.setMatrixAt(i, this.m.compose(from, this.q, this.scale.set(1, shaft, 1)))
    this.pos.copy(from).addScaledVector(this.dir, shaft)
    this.heads.setMatrixAt(i, this.m.compose(this.pos, this.q, this.scale.set(k, k, k)))
  }

  hide(i: number) {
    this.m.makeScale(0, 0, 0)
    this.shafts.setMatrixAt(i, this.m)
    this.heads.setMatrixAt(i, this.m)
  }

  commit() {
    this.shafts.instanceMatrix.needsUpdate = true
    this.heads.instanceMatrix.needsUpdate = true
  }
}
