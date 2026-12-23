import { CanvasTexture, Color, MeshPhysicalMaterial, SRGBColorSpace, Vector4, type Material, type Mesh, type Object3D } from "three";
import type { Build } from "../build/catalog";
import { inkOf, PAINTS } from "../build/tune";
import type { CarSpec } from "../cars";
import { after, NOISE } from "./shaders/glsl";

/** Peças que levam adesivo: as asas só recebem a cor. */
const STICKY = ["body", "door_l", "door_r", "hood", "hood_lb", "trunk", "bumper_front_stock", "bumper_front_lb", "bumper_rear_stock", "bumper_rear_lb", "arches_stock", "bumper_edge_stock", "fenders_stock", "fenders_lb", "flares_front_lb", "flares_front_fit", "diffuser_lb"];
/** Flocos de metal na base, por acabamento. */
const FLAKES: Record<string, number> = { gloss: 0.12, m: 0, t: 1 };
const FINISH: Record<string, { roughness: number; metalness: number; clearcoat: number }> = {
  gloss: { roughness: 0.3, metalness: 0.1, clearcoat: 1 },
  m: { roughness: 0.62, metalness: 0.05, clearcoat: 0 },
  t: { roughness: 0.34, metalness: 0.75, clearcoat: 1 },
};
const FONT = '"Dela Gothic One", Impact, sans-serif';

// adesivos projetados: de lado (esquerda na metade de cima da folha, direita na de baixo) e de cima
const LONG = 4.8; // m, no eixo Z
const TALL = 1.4; // m, no eixo Y
const WIDE = 2.1; // m, no eixo X
const PX = 2048 / LONG;

type Ctx = CanvasRenderingContext2D;
function sheet(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * PX);
  canvas.height = Math.round(h * PX);
  const map = new CanvasTexture(canvas);
  map.anisotropy = 8;
  map.colorSpace = SRGBColorSpace;
  return { c: canvas.getContext("2d")!, map };
}

/** Texto numa caixa exata, em metros. `x` e `y` são o centro. */
function word(c: Ctx, text: string, x: number, y: number, w: number, h: number) {
  c.font = `400 200px ${FONT}`;
  const m = c.measureText(text);
  c.save();
  c.translate(x - w / 2, y - h / 2);
  c.scale(w / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight), h / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent));
  c.fillText(text, m.actualBoundingBoxLeft, m.actualBoundingBoxAscent);
  c.restore();
}

/** Disco com o número vazado, separado do que estiver por baixo. */
function roundel(c: Ctx, number: string, x: number, y: number, r: number) {
  const disc = (size: number) => {
    c.beginPath();
    c.arc(x, y, size, 0, 7);
    c.fill();
  };
  c.globalCompositeOperation = "destination-out";
  disc(r + 0.03);
  c.globalCompositeOperation = "source-over";
  disc(r);
  c.globalCompositeOperation = "destination-out";
  word(c, number, x, y, r * 1.35, r * 0.85);
  c.globalCompositeOperation = "source-over";
}

function drawSide(c: Ctx, on: string, { number, decalAt }: CarSpec) {
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, c.canvas.width, c.canvas.height);
  c.fillStyle = "#fff";
  for (const side of [1, -1]) {
    const x = (z: number) => LONG / 2 - side * z;
    const y = (height: number) => TALL - height;
    c.setTransform(PX, 0, 0, PX, 0, side > 0 ? 0 : TALL * PX);
    if (on.includes("1")) roundel(c, number, x(0.33), y(decalAt[0]), 0.17);
    if (on.includes("4")) word(c, "車高短", x(-0.21), y(decalAt[1]), 0.6, 0.2);
    if (on.includes("3"))
      [0.15, 0.09, 0.045, 0.02].reduce((z, w) => {
        c.beginPath();
        // inclinados para a frente do carro, dos dois lados
        for (const [dz, height] of [[0, 0.12], [w, 0.12], [w - 0.32, 1.02], [-0.32, 1.02]]) c.lineTo(x(z - dz), y(height));
        c.fill();
        return z - w - 0.05;
      }, -0.98);
  }
}

/** De cima, com a frente do carro embaixo: lê quem está diante dele. */
function drawTop(c: Ctx, on: string, number: string) {
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, c.canvas.width, c.canvas.height);
  c.setTransform(PX, 0, 0, PX, 0, 0);
  c.fillStyle = "#fff";
  if (on.includes("2")) for (const s of [-1, 1]) c.fillRect(WIDE / 2 + s * 0.17 - 0.11, 0, 0.22, LONG);
  if (on.includes("1")) roundel(c, number, WIDE / 2, LONG / 2 + 1.42, 0.21);
}

const SWEEP = 0.8; // s para a cor nova ir do bico à traseira

/** Uma tinta para o carro inteiro. A cor nova entra da frente para trás. */
export class Paint {
  private side = sheet(LONG, TALL * 2);
  private top = sheet(WIDE, LONG);
  private shared = {
    uOld: { value: new Color(`#${PAINTS[0].hex}`) },
    uEdge: { value: -3 },
    uInk: { value: new Color() },
    uSide: { value: this.side.map },
    uTop: { value: this.top.map },
    uSize: { value: new Vector4(LONG, TALL, WIDE, 0) },
    uFlakes: { value: FLAKES.gloss },
    uRain: { value: 0 },
  };
  /** Com adesivos e sem. */
  readonly sticky = this.material(true);
  readonly plain = this.material(false);
  private hex = PAINTS[0].hex;
  private decals = "";

  constructor(private readonly car: CarSpec) {}

  private material(sticky: boolean): MeshPhysicalMaterial {
    const m = new MeshPhysicalMaterial({ name: "paint", color: `#${PAINTS[0].hex}`, ...FINISH.gloss, clearcoatRoughness: 0.04 });
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.shared);
      shader.vertexShader = after(after(shader.vertexShader, "#include <common>", "varying vec3 vAt;\nvarying vec3 vFace;"), "#include <begin_vertex>", "vAt = position;\nvFace = normal;");
      let f = after(shader.fragmentShader, "#include <common>", UNIFORMS + NOISE + BEADS + FLAKE);
      f = after(f, "#include <color_fragment>", `diffuseColor.rgb = mix(uOld, diffuseColor.rgb, smoothstep(uEdge - 0.12, uEdge + 0.12, vAt.z));\n${sticky ? STICKERS : ""}`);
      f = after(f, "#include <normal_fragment_maps>", BASE);
      f = after(f, "#include <clearcoat_normal_fragment_begin>", COAT);
      shader.fragmentShader = f;
    };
    m.customProgramCacheKey = () => `paint-${sticky}`;
    return m;
  }

  /** Troca a tinta do modelo por esta. */
  attach(nodes: Map<string, Object3D>): void {
    for (const [name, node] of nodes)
      node.traverse((o) => {
        const mesh = o as Mesh;
        if (mesh.isMesh && (mesh.material as Material).name === "paint") mesh.material = STICKY.includes(name) ? this.sticky : this.plain;
      });
  }

  set({ paint = PAINTS[0].hex, finish = "gloss", decals = "" }: Build, cut: boolean): void {
    if (paint !== this.hex) {
      this.shared.uOld.value.copy(this.sticky.color);
      this.shared.uEdge.value = cut ? -3 : 2.6;
      this.hex = paint;
    } else if (cut) this.shared.uEdge.value = -3;
    for (const m of [this.sticky, this.plain]) m.color.set(`#${paint}`), Object.assign(m, FINISH[finish]);
    this.shared.uFlakes.value = FLAKES[finish];
    this.shared.uInk.value.set(inkOf(paint));
    if (decals !== this.decals) {
      this.decals = decals;
      this.draw();
    }
  }

  /** Gotas sobre a pintura, de 0 a 1. */
  rain(amount: number): void {
    this.shared.uRain.value = amount;
  }

  /** Refaz os adesivos; chamada de novo quando a fonte chega. */
  draw(): void {
    drawSide(this.side.c, this.decals, this.car);
    drawTop(this.top.c, this.decals, this.car.number);
    this.side.map.needsUpdate = this.top.map.needsUpdate = true;
  }

  tick(delta: number): void {
    if (this.shared.uEdge.value > -3) this.shared.uEdge.value -= (Math.min(delta, 0.05) * 5.6) / SWEEP;
  }
}

const UNIFORMS = `
varying vec3 vAt;
varying vec3 vFace;
uniform vec3 uOld;
uniform vec3 uInk;
uniform float uEdge, uFlakes, uRain;
uniform vec4 uSize;
uniform sampler2D uSide;
uniform sampler2D uTop;
`;

/** Gotas em uma grade irregular: cada uma é uma lente pequena, que inclina o reflexo do verniz. */
const BEADS = `
vec2 skBeads(vec2 at, float size, float seed) {
  vec2 p = at / size, cell = floor(p);
  vec3 r = skHash3(vec3(cell, seed));
  vec2 d = fract(p) - 0.5 - (r.xy - 0.5) * 0.45;
  float reach = 0.1 + 0.24 * r.z * r.z;
  return d / reach * smoothstep(reach, reach * 0.8, length(d)) * step(0.35, fract(r.x * 7.0 + r.y));
}
`;

/** Flocos redondos, cada um inclinado para um lado. Somem antes de ficarem do tamanho de um pixel, quando virariam quadradinhos. */
const FLAKE = `
vec3 skFlakes(vec3 at, float size, float pixel) {
  float seen = 1.0 - smoothstep(0.3, 0.8, pixel / size);
  if (seen <= 0.0) return vec3(0.0);
  vec3 p = at / size, cell = floor(p);
  return (skHash3(cell) - 0.5) * smoothstep(0.62, 0.4, length(p - cell - 0.5)) * seen;
}
`;

/** Base da tinta: flocos que cintilam conforme o ângulo e cor mais funda nas bordas da forma. */
const BASE = `
  float skFoot = max(length(fwidth(vAt)), 0.0005);
  if (uFlakes > 0.0) {
    // tamanho fixo: de perto cintila; de longe os flocos somem no pixel e o que sobra é um metal liso, com o reflexo mais aberto
    vec3 flake = skFlakes(vAt, 0.0011, skFoot) + skFlakes(vAt.zxy + 7.3, 0.0024, skFoot) * 0.7;
    normal = normalize(normal + flake * uFlakes * 0.3);
    roughnessFactor = min(1.0, roughnessFactor + 0.07 * uFlakes * smoothstep(0.0004, 0.0016, skFoot));
    float skFacing = saturate(dot(nonPerturbedNormal, normalize(vViewPosition)));
    diffuseColor.rgb *= mix(1.0, 0.62 + 0.5 * skFacing, uFlakes);
  }
  vec3 skDrops = vec3(0.0);
  if (uRain > 0.0) {
    vec3 side = abs(vFace);
    bool top = side.y > max(side.x, side.z) * 0.7;
    bool flank = side.x > side.z;
    vec2 at = top ? vAt.xz : flank ? vAt.zy : vAt.xy;
    vec2 bead = (skBeads(at, 0.034, 1.0) + skBeads(at, 0.017, 4.0) * 0.8) * uRain * 0.55 * (1.0 - smoothstep(0.006, 0.02, skFoot));
    skDrops = mat3(viewMatrix) * (top ? vec3(bead.x, 0.0, bead.y) : flank ? vec3(0.0, bead.y, bead.x) : vec3(bead, 0.0));
    #ifndef USE_CLEARCOAT
      normal = normalize(normal + skDrops);
    #endif
  }
`;

/** Verniz: ondulação de casca de laranja, quase invisível, e as gotas. */
const COAT = `
  #ifdef USE_CLEARCOAT
    vec3 skPeel = vec3(skNoise(vAt.zy * 160.0 + vAt.x * 90.0), skNoise(vAt.xz * 160.0), skNoise(vAt.xy * 160.0 + vAt.z * 90.0)) - 0.5;
    clearcoatNormal = normalize(clearcoatNormal + skPeel * 0.022 * (1.0 - smoothstep(0.002, 0.008, skFoot)) + skDrops);
  #endif
`;

// u cresce para a direita de quem olha; faces de dentro ficam sem adesivo
const STICKERS = `
  vec3 facing = abs(vFace);
  vec2 sideUv = vec2(0.5 - sign(vAt.x) * vAt.z / uSize.x, 0.5 * clamp(vAt.y / uSize.y, 0.0, 1.0) + (vAt.x > 0.0 ? 0.5 : 0.0));
  vec2 topUv = vec2(0.5 + vAt.x / uSize.z, 0.5 - vAt.z / uSize.x);
  float sideInk = texture2D(uSide, sideUv).a * step(0.0, vFace.x * vAt.x);
  float topInk = texture2D(uTop, topUv).a * step(-0.3, vFace.y);
  float ink = facing.x > 0.8 * max(facing.y, facing.z) ? sideInk : topInk;
  diffuseColor.rgb = mix(diffuseColor.rgb, uInk, ink);
`;

/** Placa de carro de exposição: não imita a de nenhum país. */
export function plateTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const c = canvas.getContext("2d")!;
  const map = new CanvasTexture(canvas);
  map.anisotropy = 8;
  map.colorSpace = SRGBColorSpace;
  const write = (text: string) => {
    c.fillStyle = "#f4f4f2";
    c.fillRect(0, 0, 512, 256);
    c.strokeStyle = c.fillStyle = "#0a0a0b";
    c.lineWidth = 10;
    c.strokeRect(12, 12, 488, 232);
    c.textAlign = "center";
    c.font = `400 30px ${FONT}`;
    c.fillText("SHAKOTAN", 256, 60);
    let size = 130;
    do c.font = `400 ${size}px ${FONT}`;
    while (c.measureText(text).width > 450 && (size -= 4) > 40);
    c.fillText(text, 256, 145 + size * 0.36);
    map.needsUpdate = true;
  };
  return { map, write };
}
