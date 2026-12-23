import { AdditiveBlending, Color, DepthTexture, HalfFloatType, LinearSRGBColorSpace, NoBlending, NoToneMapping, ShaderMaterial, Vector2, WebGLRenderTarget, type Camera, type Scene, type WebGLRenderer } from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
import type { CarSpec } from "../../cars";
import type { FilterId } from "../filters";
import type { StageLook } from "../stages/stages";
import { aimFilter, filterMaterial, fitCar } from "./filters";
import { clock, NOISE } from "./glsl";

const VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const LEVELS = 5;

const pass = (fragmentShader: string, uniforms: ShaderMaterial["uniforms"], add = false) =>
  new ShaderMaterial({ vertexShader: VERTEX, fragmentShader, uniforms, depthTest: false, depthWrite: false, blending: add ? AdditiveBlending : NoBlending });

/** Reduz pela metade com 5 leituras. A primeira separa o que brilha e doma pontos isolados, que piscariam. */
const DOWN = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D tMap;
  uniform vec2 uTexel;
  uniform float uFrom;
  vec3 tap(vec2 o) {
    vec3 c = max(texture2D(tMap, vUv + o * uTexel).rgb, 0.0);
    if (uFrom > 0.0) {
      float peak = max(c.r, max(c.g, c.b));
      c *= smoothstep(uFrom * 0.75, uFrom * 1.5, peak) * min(1.0, 24.0 / max(peak, 0.001));
      c /= 1.0 + 0.12 * peak;
    }
    return c;
  }
  void main() {
    vec3 c = tap(vec2(0.0)) * 4.0 + tap(vec2(-1.0)) + tap(vec2(1.0)) + tap(vec2(1.0, -1.0)) + tap(vec2(-1.0, 1.0));
    gl_FragColor = vec4(c / 8.0, 1.0);
  }`;
const UP = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D tMap;
  uniform vec2 uTexel;
  void main() {
    vec3 c = vec3(0.0);
    for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++)
      c += texture2D(tMap, vUv + vec2(x, y) * uTexel).rgb * float((2 - abs(x)) * (2 - abs(y)));
    gl_FragColor = vec4(c / 16.0, 1.0);
  }`;
const DEVELOP = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D tMap, tBloom;
  uniform vec3 uShadows, uLights;
  uniform float uTime, uBloom, uSaturation, uVignette, uFade, uAspect;
  #include <tonemapping_pars_fragment>
  ${NOISE}
  void main() {
    vec2 off = vUv - 0.5;
    float edge = dot(off, off);
    // vidro da lente: as cores se separam só perto da borda
    vec2 fringe = off * edge * 0.006;
    vec3 c = vec3(texture2D(tMap, vUv + fringe).r, texture2D(tMap, vUv).g, texture2D(tMap, vUv - fringe).b);
    c = max(c, 0.0) + texture2D(tBloom, vUv).rgb * uBloom;
    c *= uLights * (1.0 - uVignette * smoothstep(0.12, 0.62, length(off * vec2(min(uAspect, 1.5) / 1.5, 1.0) * 1.1)));
    float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c = max(mix(vec3(luma), c, uSaturation), 0.0) + uShadows * (1.0 - smoothstep(0.0, 0.35, luma));
    c = sRGBTransferOETF(vec4(ACESFilmicToneMapping(c), 1.0)).rgb;
    // grão fino: dá textura ao escuro e evita faixas no degradê do céu
    c += (skHash(gl_FragCoord.xy + fract(uTime * 7.0) * 61.0) - 0.5) * 0.014;
    gl_FragColor = vec4(c * uFade, 1.0);
  }`;

/** A lente: desenha a cena em alta faixa de luz, soma o brilho em volta das lâmpadas e revela a imagem. */
export class Lens {
  private scene: WebGLRenderTarget;
  private mips = Array.from({ length: LEVELS }, () => new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false }));
  private down = pass(DOWN, { tMap: { value: null }, uTexel: { value: new Vector2() }, uFrom: { value: 0 } });
  private up = pass(UP, { tMap: { value: null }, uTexel: { value: new Vector2() } }, true);
  private develop = pass(DEVELOP, {
    tMap: { value: null },
    tBloom: { value: this.mips[0].texture },
    uTime: clock,
    uShadows: { value: new Color() },
    uLights: { value: new Color() },
    uBloom: { value: 0 },
    uSaturation: { value: 1 },
    uVignette: { value: 0 },
    uFade: { value: 1 },
    uAspect: { value: 1 },
    toneMappingExposure: { value: 1 },
  });
  private quad = new FullScreenQuad();
  private from = 1;
  /** A máscara e um passo por filtro ligado, cada um escrevendo no seu quadro. Vazio sem filtro. */
  private filters: { material: ShaderMaterial; to: WebGLRenderTarget }[] = [];

  /** `samples`: amostras por ponto para suavizar as bordas; 0 desliga. */
  constructor(samples: number, filters: FilterId[] = []) {
    this.scene = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples });
    if (!filters.length) return;
    // só com filtro ligado: a profundidade da cena e, antes deles, o passo que separa o carro do fundo
    this.scene.depthTexture = new DepthTexture(1, 1);
    const mask = new WebGLRenderTarget(1, 1, { depthBuffer: false });
    this.filters = (["mask", ...filters] as const).map((id) => {
      const material = filterMaterial(id);
      material.uniforms.tDepth.value = this.scene.depthTexture;
      if (id === "mask") return { material, to: mask };
      material.uniforms.tMask.value = mask.texture;
      return { material, to: new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false }) };
    });
  }

  /** 0 é preto, 1 é a imagem inteira: usado na troca de cenário. */
  set fade(v: number) {
    this.develop.uniforms.uFade.value = v;
  }

  /** Medidas do carro em cena: o borrão precisa saber onde estão as rodas. */
  fit(size: CarSpec["size"]): void {
    for (const { material } of this.filters) fitCar(material, size);
  }

  look({ bloom, grade }: StageLook): void {
    const u = this.develop.uniforms;
    this.from = bloom.from;
    u.uBloom.value = bloom.strength;
    u.uShadows.value.set(grade.shadows);
    u.uLights.value.set(grade.lights);
    u.uSaturation.value = grade.saturation;
    u.uVignette.value = grade.vignette;
    u.toneMappingExposure.value = grade.exposure;
  }

  resize(width: number, height: number): void {
    const [w, h] = [Math.max(1, Math.round(width)), Math.max(1, Math.round(height))];
    this.scene.setSize(w, h);
    for (const { material, to } of this.filters) {
      to.setSize(w, h);
      material.uniforms.uAspect.value = w / h;
    }
    this.mips.forEach((m, i) => m.setSize(Math.max(1, w >> (i + 1)), Math.max(1, h >> (i + 1))));
    this.develop.uniforms.uAspect.value = w / h;
  }

  private draw(gl: WebGLRenderer, material: ShaderMaterial, from: WebGLRenderTarget, to: WebGLRenderTarget | null): void {
    material.uniforms.tMap.value = from.texture;
    material.uniforms.uTexel?.value.set(1 / from.width, 1 / from.height);
    this.quad.material = material;
    gl.setRenderTarget(to);
    this.quad.render(gl);
  }

  render(gl: WebGLRenderer, scene: Scene, camera: Camera): void {
    gl.setRenderTarget(this.scene);
    gl.render(scene, camera);
    const { autoClear, toneMapping, outputColorSpace } = gl;
    // o último passo já entrega a cor pronta para a tela
    gl.autoClear = false;
    gl.toneMapping = NoToneMapping;
    gl.outputColorSpace = LinearSRGBColorSpace;
    let image = this.scene;
    for (const { material, to } of this.filters) {
      aimFilter(material, camera);
      this.draw(gl, material, image, to);
      if (to !== this.filters[0].to) image = to;
    }
    this.mips.forEach((m, i) => {
      this.down.uniforms.uFrom.value = i ? 0 : this.from;
      this.draw(gl, this.down, i ? this.mips[i - 1] : image, m);
    });
    for (let i = LEVELS - 1; i > 0; i--) this.draw(gl, this.up, this.mips[i], this.mips[i - 1]);
    this.draw(gl, this.develop, image, null);
    Object.assign(gl, { autoClear, toneMapping, outputColorSpace });
  }

  dispose(): void {
    for (const it of [this.scene, ...this.mips, this.down, this.up, this.develop, this.quad, ...this.filters.flatMap((f) => [f.material, f.to])]) it.dispose();
    this.scene.depthTexture?.dispose();
  }
}
