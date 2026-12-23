import { Box3, Object3D, Vector3, type Mesh, type MeshStandardMaterial } from "three";
import { describe, expect, it } from "vitest";
import type { Build } from "../build/catalog";
import { stanceOf, type Stance } from "../build/tune";
import { CARS } from "../cars";
import { touched } from "./apply";
import { buildSprings, INBOARD, TOWER } from "./springs";
import { lean, LEVEL, seat } from "./stance";

const size = CARS[0].size;
const WHEELS = { fl: [0.75, 0.35, 1.4], fr: [-0.75, 0.35, 1.4], rl: [0.75, 0.35, -1.4], rr: [-0.75, 0.35, -1.4] };
const feet = Object.values(WHEELS).map(([x, y, z]) => new Vector3(x - Math.sign(x) * INBOARD, y, z));

/** Um carro na postura pedida, com a carroceria onde `applyPose` a deixaria. */
function car(stance: Stance = LEVEL, of = size, shake = 0) {
  const body = Object.assign(new Object3D(), { name: "body" });
  const nodes = new Map<string, Object3D>([["body", body]]);
  for (const [id, at] of Object.entries(WHEELS)) {
    const wheel = new Object3D();
    wheel.position.fromArray(at);
    nodes.set(`wheel_${id}`, wheel);
  }
  const springs = buildSprings(nodes, of);
  const { y, tilt } = seat(stance.drop, of);
  body.position.y = y + shake;
  body.quaternion.copy(tilt);
  springs.settle(stance);
  springs.parts.forEach((p) => p.updateMatrixWorld(true));
  return { nodes, body, ...springs };
}
const [coilOf, tubeOf, mountOf] = [0, 1, 2].map((i) => (part: Object3D) => part.children[i] as Mesh);
const heightOf = (o: Object3D) => new Box3().setFromObject(o, true).getSize(new Vector3()).y;

describe("molas", () => {
  it("fica uma por dentro de cada roda, com o pé no cubo", () => {
    const { parts } = car();
    expect(parts.map((p) => p.name)).toEqual(["spring_fl", "spring_fr", "spring_rl", "spring_rr"]);
    parts.forEach((p, i) => expect(p.position.distanceTo(feet[i])).toBeLessThan(1e-6));
  });

  it("prende o topo na carroceria, também com o carro torto", () => {
    for (const drop of [[0, 0, 0, 0], [100, 100, 100, 100], [100, 0, 0, 0], [0, 80, 20, 60]]) {
      const { parts, body } = car({ ...LEVEL, drop });
      parts.forEach((p, i) => {
        const tower = feet[i].clone().setY(feet[i].y + size.radius + TOWER).applyMatrix4((body.updateMatrixWorld(), body.matrixWorld));
        expect(mountOf(p).getWorldPosition(new Vector3()).distanceTo(tower)).toBeLessThan(1e-6);
      });
    }
  });

  it("encurta só a espiral quando o carro desce", () => {
    const [high, low] = [car(), car({ ...LEVEL, drop: [100, 100, 100, 100] })].map((c) => c.parts[0]);
    expect(heightOf(coilOf(high)) - heightOf(coilOf(low))).toBeCloseTo(0.1, 2);
    expect(heightOf(tubeOf(low))).toBeCloseTo(heightOf(tubeOf(high)), 6);
    expect(heightOf(mountOf(low))).toBeCloseTo(heightOf(mountOf(high)), 6);
  });

  it.each(CARS.flatMap((c) => [false, true].map((wide) => ({ id: c.id, wide, spec: c }))))("$id arriado, largo: $wide: as voltas não se encostam", ({ spec, wide }) => {
    const kit: Build = wide ? { fenders: "lb" } : {};
    const { parts } = car(stanceOf({ car: spec.id, suspension: "d2", air: "1", ...kit }), spec.size);
    // 8 voltas, com 0,75 deitada em cada ponta, de arame de 17 mm
    for (const p of parts) expect((heightOf(coilOf(p)) - 0.017) / 6.5).toBeGreaterThan(0.017);
  });

  it("treme com a carroceria no modo movimento", () => {
    const [still, shaken] = [car(), car(LEVEL, size, 0.004)].map((c) => mountOf(c.parts[0]).getWorldPosition(new Vector3()).y);
    expect(shaken - still).toBeCloseTo(0.004, 6);
  });

  it("sobe o pé com a roda inclinada e ignora a roda para fora", () => {
    const { parts } = car({ drop: [0, 0, 0, 0], camber: [8, 0], offset: [20, 20] });
    const { rise } = lean(8, 1, size);
    parts.forEach((p, i) => expect(p.position.distanceTo(feet[i].clone().setY(feet[i].y + (i < 2 ? rise : 0)))).toBeLessThan(1e-6));
  });

  it("guarda o lugar mesmo que a roda de fábrica saia", () => {
    const { nodes, parts, settle } = car();
    nodes.get("wheel_fl")!.position.x += 0.9;
    settle(LEVEL);
    expect(parts[0].position.distanceTo(feet[0])).toBeLessThan(1e-6);
  });

  it("é vermelha com amortecedor cinza, em peças compartilhadas", () => {
    const { parts } = car();
    for (const p of parts) expect(p.children.map((m) => ((m as Mesh).material as MeshStandardMaterial).name)).toEqual(["spring", "damper", "damper"]);
    for (const of of [coilOf, tubeOf, mountOf]) expect(new Set(parts.map((p) => of(p).geometry)).size).toBe(1);
  });

  it("não segura o toque: passa para a peça de trás", () => {
    const { nodes, body, parts } = car();
    expect(touched([{ object: coilOf(parts[0]) }, { object: body }], nodes)).toBe("body");
  });
});
