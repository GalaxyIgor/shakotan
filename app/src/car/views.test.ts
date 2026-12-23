import { PerspectiveCamera, Vector3 } from "three";
import { PRESETS, SLOTS } from "../build/catalog";
import { plan } from "./timeline";
import { FOV, lensOf, shotsFor, travel, viewFor, VIEWS, type ViewId } from "./views";

test("toda posição do catálogo tem uma câmera", () => {
  for (const s of SLOTS) expect(VIEWS).toHaveProperty(s.id);
});

const ids = Object.keys(VIEWS) as ViewId[];

test.each(ids)("%s: a câmera fica fora do carro e acima do chão, em qualquer tela", (id) => {
  for (const aspect of [0.6, 1, 1.9]) {
    const { position: [x, y, z] } = viewFor(id, aspect);
    expect(y).toBeGreaterThan(0.15);
    expect(Math.abs(x) > 1.4 || Math.abs(z) > 2.9).toBe(true);
  }
});

test("a viagem dá a volta: nunca atravessa o carro, entre quaisquer vistas", () => {
  for (const a of ids)
    for (const b of ids)
      for (let t = 0; t <= 1; t += 0.05) {
        const { position: p } = travel(viewFor(a, 1), viewFor(b, 1), t);
        const inside = Math.abs(p[0]) < 1.1 && p[1] < 1.4 && Math.abs(p[2]) < 2.4;
        expect(inside, `${a} → ${b} em ${t.toFixed(2)}`).toBe(false);
      }
});

test("a viagem começa e termina nas vistas certas", () => {
  const [a, b] = [viewFor("bumper", 1), viewFor("wing", 1)];
  expect(new Vector3(...travel(a, b, 0).position).distanceTo(new Vector3(...a.position))).toBeLessThan(1e-6);
  expect(new Vector3(...travel(a, b, 1).position).distanceTo(new Vector3(...b.position))).toBeLessThan(1e-6);
});

test.each([["celular em pé", 375, 420], ["celular deitado", 480, 375], ["computador", 1280, 560], ["tela larga", 1920, 800]])("%s: carro inteiro nas vistas gerais", (_, w, h) => {
  for (const id of ["start", "front", "side", "rear", "suspension", "fenders"] as ViewId[]) {
    const v = viewFor(id, w / h);
    const cam = new PerspectiveCamera(lensOf(w / h), w / h, 0.1, 80);
    cam.position.set(...v.position);
    cam.lookAt(...v.target);
    cam.updateMatrixWorld();
    for (const x of [-1.08, 1.08])
      for (const y of [0, 1.35])
        for (const z of [-2.33, 2.33]) {
          const p = new Vector3(x, y, z).project(cam);
          expect(Math.abs(p.x), id).toBeLessThanOrEqual(1);
          expect(Math.abs(p.y), id).toBeLessThanOrEqual(0.85);
        }
  }
});

describe("câmera acompanha a mudança", () => {
  test("uma peça: vai até ela", () => {
    expect(shotsFor({}, { wing: "v1" })).toEqual([{ id: "wing", at: 0 }]);
    expect(shotsFor({ wheels: "se-f1m" }, {})).toEqual([{ id: "wheels", at: 0 }]);
  });
  test("kit: mostra a frente e dá a volta quando começa a traseira", () => {
    const [a, b] = shotsFor({}, PRESETS.kit1);
    expect(a).toEqual({ id: "start", at: 0 });
    expect(b.id).toBe("rear34");
    const rear = plan({}, PRESETS.kit1).find((s) => s.slot === "diffuser")!;
    expect(b.at).toBeGreaterThan(0.4);
    expect(b.at).toBeLessThan(rear.start);
  });
  test("só peças de trás: vai direto para trás", () => {
    expect(shotsFor({}, { wing: "v1", diffuser: "lb" })).toEqual([{ id: "rear34", at: 0 }]);
  });
  test("nada mudou: não mexe", () => {
    expect(shotsFor({ wing: "v1" }, { wing: "v1" })).toEqual([]);
  });
});

test.each(ids)("%s: em tela muito alta a câmera não se afasta mais, a lente abre e o enquadramento de lado a lado não muda", (id) => {
  const [narrow, limit] = [375 / 812, 1.3];
  expect(viewFor(id, narrow)).toEqual(viewFor(id, limit));
  const across = (aspect: number) => Math.tan((lensOf(aspect) * Math.PI) / 360) * aspect;
  expect(across(narrow)).toBeCloseTo(across(limit));
  expect(lensOf(1.4)).toBe(FOV);
});

test.each(ids)("%s: nem na tela mais alta a câmera sai da rua de Tokyo", (id) => {
  expect(Math.abs(viewFor(id, 375 / 812).position[0])).toBeLessThan(8.6);
});
