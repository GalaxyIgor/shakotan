import { type Build } from "./build";
import { PRESETS, SLOTS } from "./catalog";
import { decode, encode } from "./link";

test("códigos são únicos e seguros em um endereço", () => {
  const codes = SLOTS.flatMap((s) => s.options.map((o) => o.code));
  expect(new Set(codes).size).toBe(codes.length);
  for (const c of codes) expect(c).toMatch(/^[a-z][a-z0-9]+$/);
});

test("formato publicado: links antigos não podem quebrar", () => {
  expect(encode({ ...PRESETS.kit2c, headlights: "alpharex", taillights: "alpharex", wheels: "se-f1m", suspension: "d2", exhaust: "fi" })).toBe("1.fb.rd.w2c.wf.hl.tl.sw.as.ex");
  expect(encode(PRESETS.kit1)).toBe("1.fb.rd.w1.wf");
  expect(encode({ wing: "v2-frp" })).toBe("1.w2");
});

test("ida e volta em todas as combinações", () => {
  let all: Build[] = [{}];
  for (const s of SLOTS) all = all.flatMap((b) => [b, ...s.options.map((o) => ({ ...b, [s.id]: o.id }))]);
  expect(all).toHaveLength(2 ** 8 * 4);
  for (const b of all) expect(decode(encode(b))).toEqual({ build: b, dropped: [], newer: false });
});

test("carro original não suja o endereço", () => {
  expect(encode({})).toBe("");
  for (const h of ["", "#", "#1"]) expect(decode(h)).toEqual({ build: {}, dropped: [], newer: false });
});

test.each(["#1.fb.w1.", "#1.fb.w1)", "#1.fb.w1),", "#1.FB.W1", "#1.fb.w1%20", " #1.fb.w1 "])("lixo de quem colou o link não atrapalha: %s", (h) => {
  expect(decode(h)).toEqual({ build: { bumper: "lb", wing: "v1" }, dropped: [], newer: false });
});

test("peça desconhecida fica de fora e é avisada", () => {
  expect(decode("#1.fb.zz9")).toEqual({ build: { bumper: "lb" }, dropped: ["zz9"], newer: false });
});

test("duas asas: vale a primeira, a outra é avisada", () => {
  expect(decode("#1.w1.w2c")).toEqual({ build: { wing: "v1" }, dropped: ["w2c"], newer: false });
});

test("a mesma peça repetida não gera aviso", () => {
  expect(decode("#1.fb.fb")).toEqual({ build: { bumper: "lb" }, dropped: [], newer: false });
});

test("versão mais nova abre o que reconhece e avisa", () => {
  expect(decode("#2.fb.novo")).toEqual({ build: { bumper: "lb" }, dropped: ["novo"], newer: true });
});

test("endereço que não é nosso abre o original e avisa", () => {
  const d = decode("#qualquer-coisa");
  expect(d.build).toEqual({});
  expect(d.dropped.length).toBeGreaterThan(0);
});

test("nomes internos do JavaScript não viram peça", () => {
  expect(decode("#1.constructor.tostring").build).toEqual({});
});
