import { readdirSync, readFileSync } from "node:fs";
import { vi } from "vitest";
import { flickerAt } from "./Common";
import { STAGE_IDS, STAGES, savedStage, saveStage } from "./stages";

afterEach(() => vi.unstubAllGlobals());
const storage = (start?: string) => {
  let value: string | null = start ?? null;
  vi.stubGlobal("window", { localStorage: { getItem: () => value, setItem: (_: string, v: string) => (value = v) } });
};

test.each(STAGE_IDS)("o cenário %s tem luz própria e a mesma quantidade de lâmpadas dos outros", (id) => {
  const { lamps, sun } = STAGES[id];
  expect(lamps).toHaveLength(4); // outro número recompilaria os materiais do carro na troca
  expect(sun.power).toBeGreaterThan(0);
  const setup = (s: (typeof STAGES)[typeof id]) => s.lamps.map((l) => l.color + l.power).join();
  expect(STAGE_IDS.filter((other) => setup(STAGES[other]) === setup(STAGES[id]))).toEqual([id]);
});

test("o cenário escolhido volta na próxima visita", () => {
  storage();
  expect(savedStage()).toBe("garage");
  saveStage("tokyo");
  expect(savedStage()).toBe("tokyo");
});

test("valor desconhecido ou leitura proibida cai na garagem", () => {
  storage("lua");
  expect(savedStage()).toBe("garage");
  vi.stubGlobal("window", {
    get localStorage() {
      throw new Error("proibido");
    },
  });
  expect(savedStage()).toBe("garage");
  expect(() => saveStage("track")).not.toThrow();
});

test("a lâmpada com mau contato nunca passa de 3 piscadas por segundo", () => {
  const drops: number[] = [];
  for (let t = 0.01; t < 30; t += 0.01) if (flickerAt(t) < 1 && flickerAt(t - 0.01) === 1) drops.push(t);
  expect(drops.length).toBeGreaterThan(0);
  for (const start of drops) expect(drops.filter((t) => t >= start && t < start + 1).length).toBeLessThanOrEqual(3);
});

test("toda letra japonesa dos letreiros tem fonte carregada", () => {
  const css = readFileSync("src/ui/fonts.css", "utf8");
  const ranges = [...css.matchAll(/U\+([0-9A-F]+)(?:-([0-9A-F]+))?/gi)].map(([, a, b]) => [parseInt(a, 16), parseInt(b ?? a, 16)]);
  const code = readdirSync("src/car/stages").filter((f) => /^(?!.*test).*\.tsx?$/.test(f)).map((f) => readFileSync(`src/car/stages/${f}`, "utf8")).join("");
  // "ー" fica de fora: na vertical e na loja de lámen ele é desenhado como um traço
  const letters = new Set(code.match(/[\u3041-\u30fb\u4e00-\u9fff]/g));
  expect(letters.size).toBeGreaterThan(20);
  expect([...letters].filter((c) => !ranges.some(([a, b]) => c.codePointAt(0)! >= a && c.codePointAt(0)! <= b))).toEqual([]);

  // e o arquivo apontado tem mesmo a letra: o pacote da fonte diz qual pedaço traz cada uma
  const faces = (text: string) => [...text.matchAll(/files\/([\w-]+)\.woff2[^;]*;\s*unicode-range:\s*([^;]+);/g)].map(([, file, list]) => ({ file, has: (c: string) => list.split(",").some((r) => { const [a, b = a] = r.trim().slice(2).split("-").map((h) => parseInt(h, 16)); return c.codePointAt(0)! >= a && c.codePointAt(0)! <= b; }) }));
  const [mine, real] = [faces(css), faces(readFileSync("node_modules/@fontsource/dela-gothic-one/400.css", "utf8"))];
  expect(real.length).toBeGreaterThan(50);
  expect([...letters].filter((c) => !mine.some((f) => f.has(c) && real.some((r) => r.file === f.file && r.has(c))))).toEqual([]);
});

/** Caixa e triângulos de cada malha, lidos do cabeçalho do arquivo: as posições são comprimidas, então a escala vem do nó. */
function models(file: string) {
  const bytes = readFileSync(`public/models/${file}`);
  const gltf = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString());
  const list = gltf.nodes.filter((n: { mesh?: number }) => n.mesh !== undefined).map((n: { name: string; mesh: number; scale?: number[]; translation?: number[] }) => {
    const { attributes, indices } = gltf.meshes[n.mesh].primitives[0];
    const a = gltf.accessors[attributes.POSITION];
    const unit = a.normalized ? (a.componentType === 5122 ? 32767 : 127) : 1;
    const world = (v: number[]) => v.map((x, i) => (x / unit) * (n.scale?.[i] ?? 1) + (n.translation?.[i] ?? 0));
    return { name: n.name, min: world(a.min), max: world(a.max), triangles: gltf.accessors[indices].count / 3, attributes: Object.keys(attributes) };
  });
  return list as { name: string; min: number[]; max: number[]; triangles: number; attributes: string[] }[];
}

test.each(["r34", "r35", "r35lb"])("o carro de fundo %s fica apoiado no chão, tem o tamanho certo e é leve", (car) => {
  const parts = models("guests.glb").filter((m) => m.name.startsWith(`${car}_`));
  const [min, max] = [0, 1, 2].reduce(([a, b], i) => [[...a, Math.min(...parts.map((p) => p.min[i]))], [...b, Math.max(...parts.map((p) => p.max[i]))]], [[], []] as number[][]);
  expect(Math.abs(min[1])).toBeLessThan(0.03);
  expect(max[1]).toBeLessThan(1.6);
  expect(max[2] - min[2]).toBeGreaterThan(4.3);
  expect(max[2] - min[2]).toBeLessThan(5);
  expect(max[0] - min[0]).toBeLessThan(2.3);
  expect(parts.reduce((sum, p) => sum + p.triangles, 0)).toBeLessThan(16000);
  for (const finish of ["paint", "rim", "glass", "front", "rear"]) expect(parts.map((p) => p.name)).toContain(`${car}_${finish}`);
});

test("todo objeto usado nos cenários existe em props.glb, com cor nos vértices", () => {
  const props = models("props.glb");
  const code = [...["Meet", "Track", "Tokyo"].map((f) => `src/car/stages/${f}.tsx`), "src/car/Garage.tsx"].map((f) => readFileSync(f, "utf8")).join("");
  const used = new Set([...code.matchAll(/(?:id: |person\(|crew\()"(\w+)"/g)].map((m) => m[1]));
  expect(used.size).toBeGreaterThan(15);
  expect([...used].filter((id) => !props.some((p) => p.name === id))).toEqual([]);
  expect(props.every((p) => p.attributes.includes("COLOR_0"))).toBe(true);
});
