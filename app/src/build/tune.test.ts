import { sameBuild, total } from "./build";
import { decode, encode } from "./link";
import { choose } from "./build";
import { inkOf, maxDrop, setHeight, stanceOf, toggleDecal, tuneSummary, pair } from "./tune";
import type { Build } from "./catalog";

const FULL: Build = { suspension: "d2", fenders: "lb", paint: "c4101c", finish: "m", rim: "c9972e", decals: "134", plate: "lb35", height: "050050070070", camber: "3050", offset: "2025", air: "1" };

test("ajustes nunca mudam o total", () => {
  expect(total(FULL)).toBe(total({ suspension: "d2", fenders: "lb" }));
});
test("ida e volta no link com todos os ajustes", () => {
  expect(encode(FULL)).toBe("1.wf.as.pc4101c.fm.rc9972e.d134.n0lb35.h050050070070.b3050.o2025.ar1");
  expect(decode(encode(FULL))).toEqual({ build: FULL, dropped: [], newer: false });
});
test.each(["pzzzzzz", "pfff", "d11", "d5", "d", "n0", "n0muitolongo", "h050", "h050050050999", "b9900", "o4100", "ar2", "fx"])("ajuste inválido fica de fora e é avisado: %s", (t) => {
  expect(decode(`#1.fb.${t}`)).toEqual({ build: { bumper: "lb" }, dropped: [t], newer: false });
});
test("duas cores no link: vale a primeira", () => {
  expect(decode("#1.pc4101c.p000000")).toEqual({ build: { paint: "c4101c" }, dropped: ["p000000"], newer: false });
});
test("altura e arriado não existem sem a suspensão", () => {
  expect(decode("#1.fb.h050050050050.ar1").build).toEqual({ bumper: "lb" });
  expect(choose(FULL, "suspension", null)).not.toHaveProperty("height");
  expect(choose(FULL, "suspension", null)).not.toHaveProperty("air");
});
test("montagens com ajustes diferentes são diferentes", () => {
  expect(sameBuild({ paint: "c4101c" }, {})).toBe(false);
  expect(sameBuild({ paint: "c4101c" }, { paint: "c4101c" })).toBe(true);
});
test("carro de fábrica: nada baixo, nada inclinado", () => {
  expect(stanceOf({})).toEqual({ drop: [0, 0, 0, 0], camber: [0, 0], offset: [0, 0] });
});
test("a altura respeita o limite dos para-lamas, mesmo vinda de um link", () => {
  for (const fenders of [undefined, "lb"]) {
    const b: Build = { suspension: "d2", fenders, height: "100100100100" };
    const s = stanceOf(b);
    expect(s.drop).toEqual([maxDrop(b, 0), maxDrop(b, 0), maxDrop(b, 1), maxDrop(b, 1)]);
  }
  expect(maxDrop({ fenders: "lb" }, 0)).toBeGreaterThan(maxDrop({}, 0));
});
test("arriar leva ao limite", () => {
  const b: Build = { suspension: "d2", fenders: "lb" };
  expect(stanceOf({ ...b, air: "1" }).drop[0]).toBe(maxDrop(b, 0));
  expect(stanceOf({ ...b, air: "1" }).drop[0]).toBeGreaterThan(stanceOf(b).drop[0]);
});
test("mexer na altura instala a suspensão e enche o ar; só as rodas pedidas mudam", () => {
  expect(setHeight({ air: "1", suspension: "d2" }, [0, 1], 20)).toEqual({ suspension: "d2", air: undefined, height: "020020050050" });
});
test("entre dois pontos medidos vale o mais seguro", () => {
  const at = (camber: string, offset: string) => maxDrop({ fenders: "lb", camber, offset }, 1);
  expect(at("0030", "2025")).toBe(Math.min(at("0020", "2020"), at("0040", "2020"), at("0020", "2030"), at("0040", "2030")));
});
test("cambagem e offset por eixo; o padrão não ocupa o link", () => {
  expect(pair({}, "camber", 1, 3.5)).toEqual({ camber: "0035" });
  expect(pair({ camber: "0035" }, "camber", 1, 0)).toEqual({ camber: undefined });
  expect(stanceOf(pair({}, "offset", 0, -15)).offset).toEqual([-15, 0]);
});
test("adesivos ligam e desligam em ordem fixa", () => {
  expect(toggleDecal("3", "1")).toBe("13");
  expect(toggleDecal("13", "3")).toBe("1");
  expect(toggleDecal("1", "1")).toBeUndefined();
});
test("adesivo contrasta com a cor", () => {
  expect(inkOf(undefined)).toBe(inkOf("f2c010"));
  expect(inkOf("0b0c0e")).not.toBe(inkOf(undefined));
});
test("a ficha descreve os ajustes", () => {
  expect(tuneSummary(FULL)).toEqual([
    ["Pintura", "Vermelho, fosco"], ["Adesivos", "Número 35, Cortes, 車高短"], ["Placa", "LB35"], ["Cor da roda", "Dourado"],
    ["Altura", "arriado"], ["Cambagem", "3° na frente, 5° atrás"], ["Roda para fora", "0 mm na frente, +5 mm atrás"],
  ]);
  expect(tuneSummary({ paint: "123456" })).toEqual([["Pintura", "#123456, brilho"]]);
  expect(tuneSummary({ bumper: "lb" })).toEqual([]);
});
