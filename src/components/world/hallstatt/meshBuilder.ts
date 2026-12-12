import * as THREE from 'three'

export type Point = [number, number, number]

export class MeshBuilder {
  private positions: number[] = []
  private colors: number[] = []

  tri(a: Point, b: Point, c: Point, color: THREE.Color) {
    for (const p of [a, b, c]) {
      this.positions.push(p[0], p[1], p[2])
      this.colors.push(color.r, color.g, color.b)
    }
  }

  quad(a: Point, b: Point, c: Point, d: Point, color: THREE.Color) {
    this.tri(a, b, c, color)
    this.tri(a, c, d, color)
  }

  box(
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    color: THREE.Color,
    top?: THREE.Color
  ) {
    const shade = color.clone().multiplyScalar(0.9)
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], color)
    this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], shade)
    this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], shade)
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], color)
    this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], top ?? color)
  }

  gableRoof(
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    eaveY: number,
    ridgeY: number,
    ridgeAlongX: boolean,
    roof: THREE.Color,
    wall: THREE.Color,
    over = 0.12
  ) {
    const cx = (x0 + x1) / 2
    const cz = (z0 + z1) / 2
    const shade = wall.clone().multiplyScalar(0.92)

    if (ridgeAlongX) {
      this.quad(
        [x0 - over, eaveY, z1 + over],
        [x1 + over, eaveY, z1 + over],
        [x1 + over, ridgeY, cz],
        [x0 - over, ridgeY, cz],
        roof
      )
      this.quad(
        [x1 + over, eaveY, z0 - over],
        [x0 - over, eaveY, z0 - over],
        [x0 - over, ridgeY, cz],
        [x1 + over, ridgeY, cz],
        roof
      )
      this.tri([x0, eaveY, z0], [x0, eaveY, z1], [x0, ridgeY, cz], shade)
      this.tri([x1, eaveY, z1], [x1, eaveY, z0], [x1, ridgeY, cz], wall)
    } else {
      this.quad(
        [x1 + over, eaveY, z0 - over],
        [x1 + over, eaveY, z1 + over],
        [cx, ridgeY, z1 + over],
        [cx, ridgeY, z0 - over],
        roof
      )
      this.quad(
        [x0 - over, eaveY, z1 + over],
        [x0 - over, eaveY, z0 - over],
        [cx, ridgeY, z0 - over],
        [cx, ridgeY, z1 + over],
        roof
      )
      this.tri([x0, eaveY, z1], [x1, eaveY, z1], [cx, ridgeY, z1], wall)
      this.tri([x1, eaveY, z0], [x0, eaveY, z0], [cx, ridgeY, z0], shade)
    }
  }

  pyramid(
    cx: number,
    cz: number,
    half: number,
    baseY: number,
    apexY: number,
    color: THREE.Color
  ) {
    const dark = color.clone().multiplyScalar(0.86)
    const apex: Point = [cx, apexY, cz]
    const a: Point = [cx - half, baseY, cz + half]
    const b: Point = [cx + half, baseY, cz + half]
    const c: Point = [cx + half, baseY, cz - half]
    const d: Point = [cx - half, baseY, cz - half]

    this.tri(a, b, apex, color)
    this.tri(b, c, apex, dark)
    this.tri(c, d, apex, color)
    this.tri(d, a, apex, dark)
  }

  build() {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3))
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3))
    geometry.computeVertexNormals()
    return geometry
  }
}
