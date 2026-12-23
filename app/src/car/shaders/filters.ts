import { Matrix4, NoBlending, ShaderMaterial, Vector2, Vector3, type Camera } from "three";
import type { CarSpec } from "../../cars";
import type { FilterId } from "../filters";
import { NOISE } from "./glsl";

/**
 * Meia largura, altura e meio comprimento da caixa em volta do carro. Tem folga para portas, capô e tampa abertos:
 * nenhum cenário põe nada tão perto, só o chão.
 */
export const BOX = [2.3, 2.4, 3.1] as const;

/* Os filtros olham a profundidade e acham onde cada ponto da imagem está no mundo: assim o carro,
   que está sempre no mesmo lugar, fica separado do resto em qualquer ângulo de câmera. */
const COMMON = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D tMap, tDepth, tMask;
  uniform mat4 uViewProj, uInverse;
  const vec3 BOX = vec3(${BOX.map((m) => m.toFixed(2)).join(", ")});
  ${NOISE}
  vec3 world(vec2 uv) {
    vec4 p = uInverse * vec4(vec3(uv, textureLod(tDepth, uv, 0.0).r) * 2.0 - 1.0, 1.0);
    return p.xyz / p.w;
  }
  vec2 screen(vec3 p) {
    vec4 q = uViewProj * vec4(p, 1.0);
    return q.w > 0.0 ? q.xy / q.w * 0.5 + 0.5 : vUv;
  }`;

/**
 * Separa o carro do resto, uma vez por quadro. r: quanto o foco borra; g: é carro.
 * Vale o vizinho mais nítido: na borda suavizada a cor já tem carro e a profundidade ainda é do fundo, e esse pixel
 * espalhado viraria pontinhos em volta da lataria.
 */
const MASK = /* glsl */ `
  uniform vec2 uTexel;
  float soft(vec3 p) {
    vec3 out3 = vec3(abs(p.x) - BOX.x, p.y - BOX.y, abs(p.z) - BOX.z);
    return smoothstep(0.0, 4.5, length(max(out3, 0.0)));
  }
  float onCar(vec3 p) {
    return step(abs(p.x), BOX.x) * step(abs(p.z), BOX.z) * step(0.025, p.y) * step(p.y, BOX.y);
  }
  void main() {
    vec2 m = vec2(1.0, 0.0);
    for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) {
      vec3 p = world(vUv + vec2(x, y) * uTexel);
      m = vec2(min(m.x, soft(p)), max(m.y, onCar(p)));
    }
    gl_FragColor = vec4(m, 0.0, 1.0);
  }`;

/** Lâmpada muito clara viraria um disco granulado: a média é feita com a luz comprimida, e desfeita no fim. */
const PRESS = /* glsl */ `
  vec3 press(vec3 c) { return c / (1.0 + 0.25 * max(c.r, max(c.g, c.b))); }
  vec3 release(vec3 c) { return c / max(1.0 - 0.25 * max(c.r, max(c.g, c.b)), 0.02); }
  vec3 look(vec2 uv) { return press(max(textureLod(tMap, uv, 0.0).rgb, 0.0)); }`;

/** Foco: quanto mais longe do carro, mais borrado. */
const DEPTH = /* glsl */ `${PRESS}
  uniform float uAspect;
  void main() {
    float c = texture2D(tMask, vUv).r;
    if (c < 0.02) { gl_FragColor = texture2D(tMap, vUv); return; }
    float turn = skHash(gl_FragCoord.xy) * 6.2832;
    vec3 sum = look(vUv);
    float total = 1.0;
    for (int i = 0; i < 48; i++) {
      float r = sqrt((float(i) + 0.5) / 48.0) * c * 0.018;
      float a = float(i) * 2.39996 + turn;
      vec2 uv = vUv + vec2(cos(a) / uAspect, sin(a)) * r;
      // um vizinho nítido não entra: o carro não vaza para o fundo
      float w = min(textureLod(tMask, uv, 0.0).r / c, 1.0);
      sum += look(uv) * w;
      total += w;
    }
    gl_FragColor = vec4(release(sum / total), 1.0);
  }`;

/** Borrão: o que está fora do carro escorre no sentido em que ele anda, e as rodas borram no giro. */
const BLUR = /* glsl */ `${PRESS}
  uniform float uAspect, uRim;
  uniform vec3 uHubs[4];
  uniform vec3 uEye;
  /* Este ponto da tela passa pelo disco da roda? Conta também o que se vê pelos vãos: tudo ali aparece varrido
     pelos raios. at sai com o lugar do ponto no disco. */
  float onRim(vec2 uv, vec3 hub, out vec3 at) {
    vec3 p = world(uv);
    float side = sign(hub.x);
    at = uEye + (p - uEye) * (hub.x - uEye.x) / (p.x - uEye.x);
    // o que está na frente da roda fica de fora, e a roda só borra vista por fora
    return step(side * (p.x - hub.x), 0.2) * step(0.3, side * (uEye.x - hub.x)) * step(length(at.yz - hub.yz), uRim);
  }
  void main() {
    float jitter = skHash(gl_FragCoord.xy) - 0.5;
    vec3 sum = look(vUv);
    float total = 1.0;
    for (int k = 0; k < 4; k++) {
      vec3 at, other;
      if (onRim(vUv, uHubs[k], at) < 0.5) continue;
      for (int i = 0; i < 16; i++) {
        float a = ((float(i) + jitter) / 15.0 - 0.5) * 0.6;
        vec3 d = at - uHubs[k];
        d.yz = mat2(cos(a), sin(a), -sin(a), cos(a)) * d.yz;
        vec2 uv = screen(uHubs[k] + d);
        float w = onRim(uv, uHubs[k], other);
        sum += look(uv) * w;
        total += w;
      }
      gl_FragColor = vec4(release(sum / total), 1.0);
      return;
    }
    if (texture2D(tMask, vUv).g > 0.5) { gl_FragColor = texture2D(tMap, vUv); return; }
    vec3 p = world(vUv);
    // quanto este ponto anda na tela se o mundo passar 1,4 m durante a foto. Mede num passo curto: num longo, o chão
    // perto da lente iria parar atrás dela
    vec2 slide = (screen(p + vec3(0.0, 0.0, 0.02)) - vUv) * 70.0;
    slide *= min(1.0, 0.09 / max(length(slide * vec2(uAspect, 1.0)), 0.0001));
    for (int i = 0; i < 20; i++) {
      vec2 uv = vUv + slide * ((float(i) + jitter) / 19.0 - 0.5);
      float w = 1.0 - textureLod(tMask, uv, 0.0).g;
      sum += look(uv) * w;
      total += w;
    }
    gl_FragColor = vec4(release(sum / total), 1.0);
  }`;

/** Na ordem em que passam: primeiro o borrão, depois o foco. */
export const FILTER_ORDER: FilterId[] = ["blur", "depth"];

const SHADERS = { mask: MASK, depth: DEPTH, blur: BLUR };
export function filterMaterial(id: FilterId | "mask"): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: COMMON + SHADERS[id],
    uniforms: {
      tMap: { value: null },
      tDepth: { value: null },
      tMask: { value: null },
      uTexel: { value: new Vector2() },
      uViewProj: { value: new Matrix4() },
      uInverse: { value: new Matrix4() },
      uHubs: { value: [new Vector3(), new Vector3(), new Vector3(), new Vector3()] },
      uRim: { value: 0 },
      uEye: { value: new Vector3() },
      uAspect: { value: 1 },
    },
    depthTest: false,
    depthWrite: false,
    blending: NoBlending,
  });
}

/** Põe no filtro as medidas do carro em cena. */
export function fitCar({ uniforms: u }: ShaderMaterial, { axle, track, radius }: CarSpec["size"]): void {
  u.uRim.value = radius * 0.76;
  u.uHubs.value.forEach((hub: Vector3, i: number) => hub.set(i % 2 ? -track : track, radius, i < 2 ? axle : -axle));
}

/** Põe no filtro a câmera com que a cena acabou de ser desenhada. */
export function aimFilter({ uniforms: u }: ShaderMaterial, camera: Camera): void {
  u.uViewProj.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  u.uInverse.value.copy(u.uViewProj.value).invert();
  u.uEye.value.setFromMatrixPosition(camera.matrixWorld);
}
