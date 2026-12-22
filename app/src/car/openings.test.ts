import { Object3D, Vector3 } from "three";
import { applyPose, touched } from "./apply";
import { CLOSED, Hinges, OPENINGS, pickAction, type OpeningId } from "./openings";
import { ALL_NODES } from "./parts";
import { LEVEL } from "./stance";
import { pose } from "./timeline";

const ids = Object.keys(OPENINGS) as OpeningId[];
function car() {
  const nodes = new Map(ALL_NODES.map((n) => [n, Object.assign(new Object3D(), { name: n })]));
  nodes.get("fenders_lb")!.userData = { trackOffsetFront: 0.1, trackOffsetRear: 0.2, rideDrop: 0.08 };
  nodes.get("door_l")!.userData = { hinge: [0.86, 0.6, 0.57], axis: [0, 1, 0], angle: -62 };
  nodes.get("door_r")!.userData = { hinge: [-0.86, 0.6, 0.57], axis: [0, 1, 0], angle: 62 };
  nodes.get("hood")!.userData = { hinge: [0, 0.98, 0.8], axis: [1, 0, 0], angle: -52 };
  nodes.get("trunk")!.userData = { hinge: [0, 1.08, -1.67], axis: [1, 0, 0], angle: 62 };
  nodes.get("glass_l")!.userData = { pane: { drop: 0.34, lean: [0.3, 0.5], sunk: { value: 0 } } };
  nodes.get("glass_r")!.userData = { pane: { drop: 0.34, lean: [-0.3, -0.5], sunk: { value: 0 } } };
  return nodes;
}
const at = (o: Object3D, p: [number, number, number]) => {
  o.updateMatrix();
  return new Vector3(...p).applyMatrix4(o.matrix);
};
const amounts = (v: Partial<Record<OpeningId, number>>) => ({ ...CLOSED, ...v });

describe("dobradiças", () => {
  test("abre e fecha por completo, sem passar do limite", () => {
    const h = new Hinges();
    h.go(new Set(["hood"]));
    for (let n = 0; n < 60; n++) {
      h.tick(0.03);
      expect(h.amounts.hood).toBeGreaterThanOrEqual(0);
      expect(h.amounts.hood).toBeLessThanOrEqual(1);
    }
    expect(h.amounts.hood).toBe(1);
    expect(h.busy).toBe(false);
    h.go(new Set());
    for (let n = 0; n < 60; n++) h.tick(0.03);
    expect(h.amounts.hood).toBe(0);
  });
  test("clicar de novo no meio do caminho volta dali, sem salto", () => {
    const h = new Hinges();
    h.go(new Set(["door_l"]));
    for (let n = 0; n < 8; n++) h.tick(0.03);
    const mid = h.amounts.door_l;
    h.go(new Set());
    h.tick(0.001);
    expect(Math.abs(h.amounts.door_l - mid)).toBeLessThan(0.02);
  });
  test("com animação reduzida muda na hora", () => {
    const h = new Hinges();
    h.go(new Set(["trunk"]), true);
    expect(h.amounts.trunk).toBe(1);
  });
});

describe("peças abertas", () => {
  test("a porta gira para fora, o capô e a tampa para cima; a dobradiça não sai do lugar", () => {
    const n = car();
    applyPose(n, pose({}, {}, 0), amounts({ door_l: 1, door_r: 1, hood: 1, trunk: 1 }));
    expect(at(n.get("door_l")!, [0.9, 0.6, -0.6]).x).toBeGreaterThan(1.6);
    expect(at(n.get("door_r")!, [-0.9, 0.6, -0.6]).x).toBeLessThan(-1.6);
    expect(at(n.get("hood")!, [0, 0.8, 2]).y).toBeGreaterThan(1.6);
    expect(at(n.get("trunk")!, [0, 1, -2.2]).y).toBeGreaterThan(1.4);
    expect(at(n.get("door_l")!, [0.86, 0.6, 0.57]).distanceTo(new Vector3(0.86, 0.6, 0.57))).toBeLessThan(1e-6);
  });
  test("a asa sobe junto com a tampa e volta ao lugar", () => {
    const n = car();
    applyPose(n, pose({ wing: "v1" }, { wing: "v1" }, 0), amounts({ trunk: 1 }));
    const p: [number, number, number] = [0, 1.3, -2.2];
    expect(at(n.get("wing_v1")!, p).distanceTo(at(n.get("trunk")!, p))).toBeLessThan(1e-6);
    applyPose(n, pose({ wing: "v1" }, { wing: "v1" }, 0), amounts({}));
    expect(at(n.get("wing_v1")!, p).toArray()).toEqual(p);
  });
  test("o vidro desce, some dentro da porta e mostra o interior", () => {
    const n = car();
    applyPose(n, pose({}, {}, 0), amounts({ window_l: 0.5 }));
    expect(n.get("glass_l")!.position.y).toBeCloseTo(-0.17);
    expect(n.get("glass_r")!.position.y).toBeCloseTo(0);
    expect(n.get("interior")!.visible).toBe(true);
    applyPose(n, pose({}, {}, 0), amounts({ window_l: 1 }));
    expect(n.get("glass_l")!.visible).toBe(false);
    applyPose(n, pose({}, {}, 0), amounts({}));
    expect([n.get("glass_l")!.visible, n.get("glass_l")!.position.y]).toEqual([true, 0]);
  });
  test("o vidro acompanha a porta aberta, mesmo pela metade", () => {
    const n = car();
    applyPose(n, pose({}, {}, 0), amounts({ door_l: 1, window_l: 0.5 }));
    const inDoor = at(n.get("door_l")!, [0.75 + 0.3 * 0.17 + 0.5 * 0.17 ** 2, 1.2 - 0.17, -0.3]);
    expect(at(n.get("glass_l")!, [0.75, 1.2, -0.3]).distanceTo(inDoor)).toBeLessThan(1e-6);
  });
  test("com o carro baixo, a porta aberta desce junto", () => {
    const n = car();
    applyPose(n, pose({ suspension: "d2" }, { suspension: "d2" }, 0), amounts({ door_l: 1 }), { ...LEVEL, drop: [80, 80, 80, 80] });
    expect(at(n.get("door_l")!, [0.86, 0.6, 0.57]).y).toBeCloseTo(0.52);
  });
  test("motor e interior só aparecem com algo aberto", () => {
    const n = car();
    applyPose(n, pose({}, {}, 0), amounts({}));
    expect([n.get("engine")!.visible, n.get("interior")!.visible]).toEqual([false, false]);
    applyPose(n, pose({}, {}, 0), amounts({ hood: 0.01 }));
    expect([n.get("engine")!.visible, n.get("interior")!.visible]).toEqual([true, false]);
    applyPose(n, pose({}, {}, 0), amounts({ door_r: 0.01 }));
    expect([n.get("engine")!.visible, n.get("interior")!.visible]).toEqual([false, true]);
  });
});

test("o toque ignora peças escondidas", () => {
  const n = car();
  applyPose(n, pose({}, {}, 0), CLOSED);
  const part = (name: string) => {
    const object = new Object3D();
    n.get(name)!.add(object);
    return { object };
  };
  expect(touched([part("fenders_lb"), part("engine"), part("door_l"), part("body")], n)).toBe("door_l");
  expect(touched([part("headlights_lb")], n)).toBeUndefined();
});

test("o vidro leva mais tempo que a porta", () => {
  const h = new Hinges();
  h.go(new Set(["door_l", "window_l"]));
  for (let t = 0; t < 0.8; t += 0.02) h.tick(0.02);
  expect(h.amounts.door_l).toBe(1);
  expect(h.amounts.window_l).toBeLessThan(0.7);
});

test("o que acontece ao tocar em cada parte do carro", () => {
  for (const id of ids) expect(pickAction(OPENINGS[id].node)).toEqual({ open: id });
  expect(pickAction("glass_r")).toEqual({ open: "window_r" });
  expect(pickAction("headlights_lb")).toEqual({ lights: "headlights" });
  expect(pickAction("taillights_stock")).toEqual({ lights: "taillights" });
  expect(pickAction("wheel_lb_fl")).toEqual({ section: "wheels" });
  expect(pickAction("wheel_rr")).toEqual({ section: "wheels" });
  expect(pickAction("wing_v2")).toEqual({ section: "wing" });
  expect(pickAction("bumper_front_stock")).toEqual({ section: "bumper" });
  expect(pickAction("exhaust_lb")).toEqual({ section: "exhaust" });
  expect(pickAction("body")).toBeNull();
  expect(pickAction("engine")).toBeNull();
});
