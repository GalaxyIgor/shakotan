import { Mesh, MeshDepthMaterial, RGBADepthPacking, type Material, type Object3D } from "three";
import { after, patch, type Shader } from "./shaders/glsl";

/** Um carro que acabou de carregar surge do bico à traseira, atrás de uma linha de luz branca. */
export const REVEAL = 1.2; // s
/** Entre o símbolo de carregamento sumir e o carro começar a surgir. */
export const PAUSE = 0.5; // s
const NOSE = 2.9; // m: à frente de qualquer para-choque
const TAIL = -3.1; // m: atrás de qualquer asa

/** Até onde o carro já surgiu, no eixo Z. Um só valor: há um carro em cena por vez. */
export const front = { value: -99 };
/** `t` negativo é a pausa. Depois vai de 0, nada à vista, a 1, o carro inteiro e nenhum brilho. */
export const frontAt = (t: number) => (t >= 1 ? -99 : t <= 0 ? NOSE : NOSE + (TAIL - NOSE) * t * t * (3 - 2 * t));

const VARYING = "varying float skAlong;";
// a linha tem a mesma inclinação das listras da interface
const ALONG = "skAlong = dot((modelMatrix * vec4(transformed, 1.0)).xyz, vec3(0.0, 0.18, 1.0));";

function cut<M extends Material>(m: M, glows: boolean): M {
  const { onBeforeCompile, customProgramCacheKey } = m;
  // chamada no material: a chave padrão do Three.js é o texto do onBeforeCompile de agora, o de antes da troca
  const key = customProgramCacheKey.call(m);
  m.onBeforeCompile = (shader: Shader, gl) => {
    onBeforeCompile.call(m, shader, gl);
    // modelo preparado de novo, como ao editar o código com a página aberta: só troca a linha que ele segue
    const again = "uFront" in shader.uniforms;
    shader.uniforms.uFront = front;
    if (again) return;
    shader.vertexShader = after(after(shader.vertexShader, "#include <common>", VARYING), "#include <project_vertex>", ALONG);
    const f = after(after(shader.fragmentShader, "#include <common>", `${VARYING}\nuniform float uFront;`), "#include <clipping_planes_fragment>", "if (skAlong < uFront) discard;");
    shader.fragmentShader = glows ? patch(f, "#include <opaque_fragment>", "outgoingLight += vec3(7.0) * exp((uFront - skAlong) * 14.0);\n#include <opaque_fragment>") : f;
  };
  m.customProgramCacheKey = () => `reveal-${key}`;
  return m;
}

/** Prepara todos os materiais do carro, os de sombra também: ela cresce junto com ele. */
export function revealable(scene: Object3D, extra: Material[] = []): void {
  const seen = new Set<Material>();
  const once = (m: Material, glows: boolean) => {
    if (!seen.has(m)) seen.add(cut(m, glows));
  };
  const shadow = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
  scene.traverse((o) => {
    const mesh = o as Mesh;
    if (!mesh.isMesh) return;
    for (const m of [mesh.material].flat()) once(m, true);
    once((mesh.customDepthMaterial ??= shadow), false);
  });
  for (const m of extra) once(m, true);
}
