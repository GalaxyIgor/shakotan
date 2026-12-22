// node scripts/guests.mjs <saida.glb> [triângulos por carro] [pasta para cópias sem compressão]
// Carros de fundo: tira dos modelos originais só o que se vê de fora, simplifica e separa por acabamento.
import { fork } from "node:child_process";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Document, NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTMeshoptCompression } from "@gltf-transform/extensions";
import { quantize, reorder } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import { BufferAttribute, BufferGeometry, DoubleSide, Matrix4, Ray, Vector3 } from "three";
import { MeshBVH } from "three-mesh-bvh";

const ORIGINALS = "../modelos/originais/";
const R35 = "../modelos/intermediarios/gtr-bruto.glb";
const wheels = (prefix) => ["fl", "fr", "rl", "rr"].map((w) => prefix + w);
const SHELL = ["body", "door_l", "door_r", "hood", "trunk", "glass_l", "glass_r", "taillights_stock"];

/** Acabamento de cada material. Quem não aparece aqui é "black". `null` descarta a peça. */
const R35_SKIN = { paint: "paint", glass: "glass", tire: "tire", rubber: "tire", rim: "rim", wheel: "rim", alloy: "rim", "chrome.001": "chrome", metal: "chrome", titanium: "chrome", steel: "chrome", caliper: "caliper", amber: "amber", lens: "front", led_white: "front", WhiteLightGlass: "front", chrome_light: "front", projector: "front", led_red: "rear", RedightGlass: "rear", RedLights: "rear", RedMet: "rear", marker_red: "rear", symbol_white: "white" };
const CARS = {
  r34: {
    file: `${ORIGINALS}r34-fabrica/nissan_gtr_r34_skyline__gt-r_skyline.glb`,
    skin: { Car_Paint_With_Flakes: "paint", Glass: "glass", Tire: "tire", Air_Duct_Rubber: "tire", "Material.004": "rim", Ceramic_brake_disc: "chrome", Brake_Caliper: "caliper", Exus: "chrome", Logo: "chrome", Miror: "chrome", Glass_Sefid: "lens", "Nooor.001": "front", white_light: "front", Back_Lght: "rear", BBack_LED: "rear", "Material.001": "rear", Orange_Light: "amber", Orange__Light: "amber" },
    drop: 0.045,
  },
  // o R34 com kit de modelos/originais/r34-lb fica de fora: autor original e licença desconhecidos (tarefas-r34.md)
  r35: { file: R35, skin: R35_SKIN, nodes: [...SHELL, "bumper_front_stock", "wing_stock", "arches_stock", "headlights_stock", "exhaust_stock", ...wheels("wheel_")], drop: 0.05 },
  r35lb: { file: R35, skin: R35_SKIN, nodes: [...SHELL, "bumper_front_lb", "diffuser_lb", "wing_v1", "fenders_lb", "headlights_stock", "exhaust_lb", ...wheels("wheel_lb_")], drop: 0.075 },
};
const CARE = { paint: 0.45, glass: 0.4, front: 0.5, rear: 0.5, black: 1.6, chrome: 1.3, tire: 1.2, caliper: 3 };
const ROLLING = new Set(["tire", "rim", "caliper"]);

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });

/** Uma lista de triângulos soltos por acabamento, em metros, bico para +z, apoiada em y = 0. */
async function gather({ file, skin, nodes, drop }) {
  const soup = [];
  const [v, m, nm] = [new Vector3(), new Matrix4(), new Matrix4()];
  for (const node of (await io.read(file)).getRoot().listNodes()) {
    if (!node.getMesh()) continue;
    if (nodes) {
      let owner = node;
      while (owner && !nodes.includes(owner.getName())) owner = owner.getParentNode();
      if (!owner) continue;
    }
    m.fromArray(node.getWorldMatrix());
    nm.copy(m).invert().transpose();
    for (const prim of node.getMesh().listPrimitives()) {
      const kind = skin[prim.getMaterial()?.getName()] ?? "black";
      const [pos, nor, index] = [prim.getAttribute("POSITION"), prim.getAttribute("NORMAL"), prim.getIndices()];
      const n = index ? index.getCount() : pos.getCount();
      const [P, N, e] = [new Float32Array(n * 3), new Float32Array(n * 3), []];
      for (let i = 0; i < n; i++) {
        const k = index ? index.getScalar(i) : i;
        v.fromArray(pos.getElement(k, e)).applyMatrix4(m).toArray(P, i * 3);
        if (nor) v.fromArray(nor.getElement(k, e)).transformDirection(nm).toArray(N, i * 3);
      }
      soup.push({ kind, P, N });
    }
  }
  const box = [new Vector3(1e9, 1e9, 1e9), new Vector3(-1e9, -1e9, -1e9)];
  for (const { P } of soup) for (let i = 0; i < P.length; i += 3) v.fromArray(P, i), box[0].min(v), box[1].max(v);
  const shift = new Vector3((box[0].x + box[1].x) / 2, box[0].y, (box[0].z + box[1].z) / 2);
  for (const s of soup)
    for (let i = 0; i < s.P.length; i += 3) {
      v.fromArray(s.P, i).sub(shift);
      if (!ROLLING.has(s.kind)) v.y -= drop;
      v.toArray(s.P, i);
    }
  return soup;
}

/** Direções de onde alguém pode olhar: de rente ao chão até o alto. */
const DIRS = Array.from({ length: 30 }, (_, i) => {
  const y = -0.12 + (1.1 * (i + 0.5)) / 30;
  const [r, a] = [Math.sqrt(1 - y * y), i * 2.39996];
  return new Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
});

/** Onde testar: o centro e, nos triângulos grandes, também perto das pontas. */
const SPOTS = [[1 / 3, 1 / 3], [0.1, 0.1], [0.8, 0.1], [0.1, 0.8]];

/** Fica só o triângulo visto de fora; o que está virado ao contrário é desvirado. */
function outside(soup) {
  const all = new Float32Array(soup.reduce((n, s) => n + s.P.length, 0));
  let at = 0;
  for (const s of soup) all.set(s.P, at), (s.from = at / 9), (at += s.P.length);
  const bvh = new MeshBVH(new BufferGeometry().setAttribute("position", new BufferAttribute(all, 3)));
  const [a, b, c, n, p, ray] = [new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Ray()];
  const kinds = {};
  for (const { kind, P, N } of soup) {
    const out = (kinds[kind] ??= { P: [], N: [] });
    for (let i = 0; i < P.length; i += 9) {
      a.fromArray(P, i), b.fromArray(P, i + 3), c.fromArray(P, i + 6);
      n.subVectors(b, a).cross(p.subVectors(c, a));
      const area = n.length() / 2;
      if (area < 1e-9) continue;
      n.normalize();
      let [side, views] = [0, 0];
      seen: for (const [u, w] of area > 1e-4 ? SPOTS : SPOTS.slice(0, 1)) {
        p.set(0, 0, 0).addScaledVector(a, 1 - u - w).addScaledVector(b, u).addScaledVector(c, w);
        for (const d of DIRS) {
          const facing = Math.sign(n.dot(d));
          ray.origin.copy(p).addScaledVector(n, facing * 0.0006);
          ray.direction.copy(d);
          if (!bvh.raycastFirst(ray, DoubleSide)) {
            side ||= facing || 1;
            // peça preta vista por uma fresta só, como o motor atrás da grade, não conta
            if (++views >= (kind === "black" || kind === "chrome" ? 4 : 1)) break seen;
          }
        }
      }
      if (views < (kind === "black" || kind === "chrome" ? 4 : 1)) continue;
      for (const k of side > 0 ? [0, 3, 6] : [0, 6, 3])
        for (let j = 0; j < 3; j++) out.P.push(P[i + k + j]), out.N.push(N[i + k + j]);
      // normal do vértice do lado certo
      const o = out.N.length - 9;
      for (let k = 0; k < 9; k += 3) {
        const dot = (out.N[o + k] * n.x + out.N[o + k + 1] * n.y + out.N[o + k + 2] * n.z) * side;
        if (Math.abs(dot) < 0.05) n.toArray(out.N, o + k), side < 0 && [0, 1, 2].forEach((j) => (out.N[o + k + j] *= -1));
        else if (dot < 0) for (let j = 0; j < 3; j++) out.N[o + k + j] *= -1;
      }
    }
  }
  return kinds;
}

/** Lente é farol na frente, lanterna atrás e vidro no meio. */
function lenses(kinds) {
  if (!kinds.lens) return;
  const { P, N } = kinds.lens;
  delete kinds.lens;
  for (let i = 0; i < P.length; i += 9) {
    const z = (P[i + 2] + P[i + 5] + P[i + 8]) / 3;
    const k = (kinds[z > 1.35 ? "front" : z < -1.75 ? "rear" : "glass"] ??= { P: [], N: [] });
    for (let j = 0; j < 9; j++) k.P.push(P[i + j]), k.N.push(N[i + j]);
  }
}
const weld = ({ P, N }) => {
  const [seen, index, p, n] = [new Map(), [], [], []];
  for (let i = 0; i < P.length; i += 3) {
    const key = [P[i], P[i + 1], P[i + 2]].map((x) => Math.round(x * 5000)).join() + [N[i], N[i + 1], N[i + 2]].map((x) => Math.round(x * 6)).join();
    let k = seen.get(key);
    if (k === undefined) seen.set(key, (k = p.length / 3)), p.push(P[i], P[i + 1], P[i + 2]), n.push(N[i], N[i + 1], N[i + 2]);
    index.push(k);
  }
  return { index: new Uint32Array(index), p: new Float32Array(p), n: new Float32Array(n) };
};

async function one(name, budget, output) {
  const kinds = outside(await gather(CARS[name]));
  lenses(kinds);
  const parts = Object.entries(kinds).filter(([, k]) => k.P.length).map(([kind, k]) => [kind, weld(k)]);
  await MeshoptSimplifier.ready;
  // erro em metros, menor na lataria e maior no que ninguém repara; a busca acha o menor que cabe no limite
  const cut = (error) => parts.map(([kind, g]) => [kind, g, MeshoptSimplifier.simplifyWithAttributes(g.index, g.p, 3, g.n, 3, [0.02, 0.02, 0.02], null, 0, error * (CARE[kind] ?? 1), ["ErrorAbsolute", "Prune", "Permissive"])[0]]);
  let [lo, hi] = [0.0005, 0.06];
  for (let i = 0; i < 11; i++) {
    const mid = Math.sqrt(lo * hi);
    if (cut(mid).reduce((n, [, , x]) => n + x.length / 3, 0) > budget) lo = mid;
    else hi = mid;
  }
  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene();
  const report = [];
  for (const [kind, g, index] of cut(hi)) {
    if (!index.length) continue;
    const [map, used] = [new Map(), []];
    const compact = index.map((k) => (map.has(k) || (map.set(k, used.length), used.push(k)), map.get(k)));
    const pick = (src) => new Float32Array(used.flatMap((k) => [src[k * 3], src[k * 3 + 1], src[k * 3 + 2]]));
    const attr = (array, type) => doc.createAccessor().setBuffer(buffer).setType(type).setArray(array);
    const prim = doc.createPrimitive().setIndices(attr(new Uint16Array(compact), "SCALAR")).setAttribute("POSITION", attr(pick(g.p), "VEC3")).setAttribute("NORMAL", attr(pick(g.n), "VEC3")).setMaterial(doc.createMaterial(kind));
    if (used.length > 65535) throw new Error(`${name} ${kind}: vértices demais`);
    scene.addChild(doc.createNode(`${name}_${kind}`).setMesh(doc.createMesh(`${name}_${kind}`).addPrimitive(prim)));
    report.push(`${kind} ${index.length / 3}`);
  }
  writeFileSync(output, await io.writeBinary(doc));
  console.log(name, `erro ${(hi * 1000).toFixed(1)} mm`, `visíveis ${parts.reduce((n, [, g]) => n + g.index.length / 3, 0)}`, "->", report.join(", "));
}

if (process.argv[2] === "--um") await one(process.argv[3], Number(process.argv[4]), process.argv[5]);
else {
  const [output, budget = "14000", copies] = process.argv.slice(2);
  const paths = Object.keys(CARS).map((name) => [name, join(copies ?? tmpdir(), `convidado-${name}.glb`)]);
  await Promise.all(paths.map(([name, path]) => new Promise((ok, fail) => fork(fileURLToPath(import.meta.url), ["--um", name, budget, path]).on("exit", (code) => (code ? fail(new Error(`${name} falhou`)) : ok())))));
  await MeshoptEncoder.ready;
  const doc = new Document();
  const [buffer, scene] = [doc.createBuffer(), doc.createScene()];
  for (const [, path] of paths) {
    const part = await io.readBinary(readFileSync(path));
    for (const node of part.getRoot().listNodes()) {
      const prim = node.getMesh().listPrimitives()[0];
      const copy = (a) => doc.createAccessor().setBuffer(buffer).setType(a.getType()).setArray(a.getArray().slice());
      scene.addChild(doc.createNode(node.getName()).setMesh(doc.createMesh(node.getName()).addPrimitive(doc.createPrimitive().setIndices(copy(prim.getIndices())).setAttribute("POSITION", copy(prim.getAttribute("POSITION"))).setAttribute("NORMAL", copy(prim.getAttribute("NORMAL"))))));
    }
    if (!copies) rmSync(path);
  }
  await doc.transform(reorder({ encoder: MeshoptEncoder }), quantize({ pattern: /^NORMAL/, quantizeNormal: 10 }));
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  await io.write(output, doc);
  console.log(`${output}: ${(readFileSync(output).length / 1024).toFixed(0)} kB`);
}
