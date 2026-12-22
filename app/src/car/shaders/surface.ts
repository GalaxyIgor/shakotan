import { MeshStandardMaterial } from "three";
import { after, type Shader } from "./glsl";

/** O que cada vértice é. Números iguais aos do shader abaixo. */
export const KIND = { fixed: 0, paint: 1, rim: 2, front: 3, rear: 4, glow: 5 };
/** Desenhos de lataria feitos no shader, na segunda cor do carro. */
export const PATTERN = { none: 0, stripes: 1, twoTone: 2, slashes: 3, race: 4 };

const VARYINGS = "varying vec3 vBase, vLocal, vFace;\nvarying vec4 vSurface, vAccent;\nvarying float vOn;";
const VERTEX = /* glsl */ `
  vBase = base; vSurface = surface; vLocal = position; vFace = normal; vAccent = vec4(0.0); vOn = 0.0;
  #ifdef USE_INSTANCING
    if (abs(surface.z - 1.0) < 0.1) vBase = iPaint;
    if (abs(surface.z - 2.0) < 0.1) vBase = iRim;
    vAccent = iAccent;
    vOn = iLights;
  #endif`;
const COLOR = /* glsl */ `
  diffuseColor.rgb = vBase;
  if (abs(vSurface.z - 1.0) < 0.1 && vAccent.w > 0.5) {
    float top = smoothstep(0.3, 0.45, vFace.y), side = smoothstep(0.35, 0.5, abs(vFace.x)), mark = 0.0;
    if (abs(vAccent.w - 1.0) < 0.1 || vAccent.w > 3.5) mark = skBand(abs(vLocal.x) - 0.2, 0.11) * top;
    if (abs(vAccent.w - 2.0) < 0.1) mark = 1.0 - smoothstep(0.5, 0.505, vLocal.y + 0.03 * vLocal.z);
    if (abs(vAccent.w - 3.0) < 0.1) { float d = vLocal.z + vLocal.y * 0.7; mark = side * max(skBand(d + 0.35, 0.2), max(skBand(d - 0.0, 0.1), skBand(d - 0.2, 0.045))); }
    diffuseColor.rgb = mix(diffuseColor.rgb, vAccent.rgb, mark);
    // número: disco branco na porta
    if (vAccent.w > 3.5) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86), side * skBand(length(vLocal.zy - vec2(-0.05, 0.56)), 0.2));
  }`;
const LIGHTS = /* glsl */ `
  if (vSurface.z > 2.5) {
    if (vSurface.z > 4.5) totalEmissiveRadiance += vBase * 1.8;
    else if (vSurface.z < 3.5 && vLocal.z > 0.0) totalEmissiveRadiance += vec3(1.0, 0.92, 0.78) * vOn * 3.6;
    else totalEmissiveRadiance += vec3(1.0, 0.035, 0.015) * (0.05 + vOn * 2.4);
  }`;

/** Um material para carros de fundo, pessoas e objetos: cor, brilho e metal vêm do vértice; a pintura, de cada carro. */
export function surfaceMaterial() {
  const material = new MeshStandardMaterial({ roughness: 1, metalness: 1 });
  material.onBeforeCompile = (shader: Shader) => {
    shader.vertexShader = after(after(shader.vertexShader, "#include <common>", `attribute vec3 base;\nattribute vec4 surface;\n#ifdef USE_INSTANCING\nattribute vec3 iPaint, iRim;\nattribute vec4 iAccent;\nattribute float iLights;\n#endif\n${VARYINGS}`), "#include <begin_vertex>", VERTEX);
    let f = after(shader.fragmentShader, "#include <common>", `${VARYINGS}\nfloat skBand(float d, float w) { float e = fwidth(d) + 0.0005; return 1.0 - smoothstep(w - e, w + e, abs(d)); }`);
    f = after(f, "#include <color_fragment>", COLOR);
    f = after(f, "#include <roughnessmap_fragment>", "roughnessFactor = vSurface.x;");
    f = after(f, "#include <metalnessmap_fragment>", "metalnessFactor = vSurface.y;");
    shader.fragmentShader = after(f, "#include <emissivemap_fragment>", LIGHTS);
  };
  return material;
}
