import { choose, kitComplete, summary, total, type Build } from "./build";
import { PRESETS, SLOTS } from "./catalog";

const EXTRAS: Build = { headlights: "alpharex", taillights: "alpharex", wheels: "se-f1m", suspension: "d2", exhaust: "fi" };

// a tabela da seção 4 do plano, igual à página oficial
test.each<[string, Build, number]>([
  ["original", {}, 0],
  ["kit ver.1", PRESETS.kit1, 15_500],
  ["kit ver.2, asa FRP", PRESETS.kit2, 13_780],
  ["kit ver.2, asa CFRP", PRESETS.kit2c, 14_780],
  ["kit ver.2 FRP + rodas + suspensão", { ...PRESETS.kit2, wheels: "se-f1m", suspension: "d2" }, 32_280],
  ["tudo, com asa ver.1", { ...PRESETS.kit1, ...EXTRAS }, 50_330],
])("total: %s", (_, build, expected) => {
  expect(total(build)).toBe(expected);
});

test.each<[string, Build, number]>([
  ["para-choque", { bumper: "lb" }, 4_850],
  ["difusor", { diffuser: "lb" }, 2_850],
  ["asa ver.1", { wing: "v1" }, 4_300],
  ["asa ver.2 FRP", { wing: "v2-frp" }, 2_580],
  ["asa ver.2 CFRP", { wing: "v2-cfrp" }, 3_580],
  ["para-lamas", { fenders: "lb" }, 3_500],
  ["faróis", { headlights: "alpharex" }, 4_400],
  ["lanternas", { taillights: "alpharex" }, 2_530],
  ["rodas", { wheels: "se-f1m" }, 12_700],
  ["suspensão", { suspension: "d2" }, 5_800],
  ["escape", { exhaust: "fi" }, 9_400],
])("preço avulso: %s", (_, build, expected) => {
  expect(total(build)).toBe(expected);
});

test("uma opção por posição: a asa ver.2 substitui a ver.1", () => {
  const b = choose({ wing: "v1" }, "wing", "v2-frp");
  expect(b).toEqual({ wing: "v2-frp" });
  expect(total(b)).toBe(2_580);
});

test("voltar ao original tira a peça e o preço", () => {
  expect(choose(PRESETS.kit1, "wing", null)).not.toHaveProperty("wing");
  expect(total(choose(PRESETS.kit1, "wing", null))).toBe(11_200);
});

test("escolher não altera a montagem anterior", () => {
  const before: Build = { bumper: "lb" };
  choose(before, "wing", "v1");
  expect(before).toEqual({ bumper: "lb" });
});

test("opção que não existe na posição é recusada", () => {
  expect(() => choose({}, "bumper", "v1")).toThrow(/bumper.*v1/);
});

test("só a asa ver.2 tem escolha de material", () => {
  const choices = SLOTS.flatMap((s) => {
    const labels = s.options.map((o) => o.label);
    return [...new Set(labels)].filter((l) => labels.filter((x) => x === l).length > 1).map((l) => `${s.id}: ${l}`);
  });
  expect(choices).toEqual(["wing: Asa ver.2"]);
});

test("para-lamas: preço estimado só quando o kit não está completo", () => {
  const fenders = (b: Build) => summary(b).find((l) => l.slot === "fenders")!.estimated;
  expect(fenders({ fenders: "lb" })).toBe(true);
  expect(fenders({ bumper: "lb", diffuser: "lb", fenders: "lb" })).toBe(true);
  expect(fenders(PRESETS.kit1)).toBe(false);
  expect(fenders(PRESETS.kit2c)).toBe(false);
  expect(kitComplete(choose(PRESETS.kit2, "bumper", null))).toBe(false);
});

test("toda asa avisa que é só para competição, e só elas", () => {
  const raceOnly = SLOTS.flatMap((s) => s.options.filter((o) => o.raceOnly).map((o) => `${s.id}/${o.id}`));
  expect(raceOnly).toEqual(["wing/v1", "wing/v2-frp", "wing/v2-cfrp"]);
});

test("a ficha lista na ordem do catálogo e soma o total", () => {
  const lines = summary({ exhaust: "fi", bumper: "lb" });
  expect(lines.map((l) => l.slot)).toEqual(["bumper", "exhaust"]);
  expect(lines.reduce((s, l) => s + l.price, 0)).toBe(total({ exhaust: "fi", bumper: "lb" }));
});
