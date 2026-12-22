import { MeshStandardMaterial } from "three";
import { LIGHTS_OFF, wireLamps } from "./lamps";

const ON = { headlights: true, taillights: true };
const FULL = { headlights: 1, taillights: 1 };
const names = ["led_white", "projector", "chrome_light", "amber", "led_red", "RedLights", "marker_red", "RedightGlass"];
const make = () => new Map(names.map((name) => [name, new MeshStandardMaterial({ name })]));

test("acender aumenta o brilho de toda luz; apagado, só os LEDs ficam em luz de posição", () => {
  const m = make();
  const shine = wireLamps(m);
  shine(LIGHTS_OFF, FULL);
  const off = Object.fromEntries(names.map((n) => [n, m.get(n)!.emissiveIntensity]));
  expect(names.filter((n) => n !== "RedightGlass" && off[n] > 0)).toEqual(["led_white", "led_red"]);
  shine(ON, FULL);
  for (const n of names.filter((n) => n !== "RedightGlass")) expect(m.get(n)!.emissiveIntensity, n).toBeGreaterThan(off[n] * 3);
});

test("frente e traseira acendem separadas", () => {
  const m = make();
  const shine = wireLamps(m);
  shine({ headlights: true, taillights: false }, FULL);
  expect(m.get("projector")!.emissiveIntensity).toBeGreaterThan(1);
  expect(m.get("RedLights")!.emissiveIntensity).toBe(0);
  shine({ headlights: false, taillights: true }, FULL);
  expect(m.get("projector")!.emissiveIntensity).toBe(0);
  expect(m.get("RedLights")!.emissiveIntensity).toBeGreaterThan(1);
});

test("trocar os faróis não apaga as lanternas", () => {
  const m = make();
  wireLamps(m)(ON, { headlights: 0, taillights: 1 });
  expect(m.get("led_white")!.emissiveIntensity).toBe(0);
  expect(m.get("projector")!.emissiveIntensity).toBe(0);
  expect(m.get("led_red")!.emissiveIntensity).toBeGreaterThan(1);
});

test("vermelho aceso continua vermelho, sem estourar para salmão", () => {
  const m = make();
  wireLamps(m)(ON, FULL);
  for (const n of ["led_red", "RedLights", "marker_red"]) {
    expect(m.get(n)!.emissive.g, n).toBeLessThan(0.01);
    expect(m.get(n)!.emissiveIntensity, n).toBeLessThan(2);
  }
});
