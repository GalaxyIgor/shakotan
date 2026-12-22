import { Color, MeshBasicMaterial } from "three";
import { after, NOISE, type Shader } from "../shaders/glsl";

/** Prédio à noite: janelas sorteadas no shader. A cor do vértice é a da parede; `street` tinge a parte de baixo. */
export function facadeMaterial(street: string, lit: number): MeshBasicMaterial {
  const m = new MeshBasicMaterial({ vertexColors: true });
  const uniforms = { uStreet: { value: new Color(street) }, uLit: { value: lit } };
  m.onBeforeCompile = (shader: Shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = after(after(shader.vertexShader, "#include <common>", "varying vec3 vSpot;\nvarying vec3 vWall;"), "#include <begin_vertex>", "vSpot = (modelMatrix * vec4(position, 1.0)).xyz;\nvWall = normal;");
    const f = after(shader.fragmentShader, "#include <common>", `varying vec3 vSpot;\nvarying vec3 vWall;\nuniform vec3 uStreet;\nuniform float uLit;\n${NOISE}`);
    shader.fragmentShader = after(
      f,
      "#include <color_fragment>",
      /* glsl */ `
      if (abs(vWall.y) < 0.5) {
        vec2 p = vec2(abs(vWall.x) > 0.5 ? vSpot.z : vSpot.x, vSpot.y - 4.2) / vec2(1.7, 2.9);
        float house = dot(vColor.rgb, vec3(317.0, 911.0, 533.0));
        vec2 cell = floor(p) + floor(house * 7.0);
        vec2 f = fract(p), w = fwidth(p) + 0.001;
        float seed = skHash(cell);
        float whole = skHash(vec2(cell.y, floor(house * 3.0)));
        float on = step(1.0 - uLit, seed * 0.75 + whole * 0.25) * step(0.0, p.y);
        vec2 pane = smoothstep(vec2(0.14, 0.2) - w, vec2(0.14, 0.2) + w, f) * (1.0 - smoothstep(vec2(0.86, 0.8) - w, vec2(0.86, 0.8) + w, f));
        vec3 tone = mix(vec3(1.0, 0.62, 0.3), vec3(0.62, 0.82, 1.0), step(0.62, fract(seed * 17.0)));
        // cortina e mobília: cada janela tem a sua claridade
        float inside = (0.35 + 0.65 * fract(seed * 43.0)) * (0.55 + 0.45 * skNoise(p * vec2(9.0, 4.0)));
        float far = smoothstep(0.35, 1.1, max(w.x, w.y));
        diffuseColor.rgb += mix(pane.x * pane.y * on * inside, 0.2 * uLit, far) * tone * 1.1;
        diffuseColor.rgb *= 1.0 - 0.35 * step(0.94, f.y) * (1.0 - far);
      }
      diffuseColor.rgb += uStreet * exp(-max(vSpot.y, 0.0) / 5.5) * (0.4 + 0.6 * skNoise(vSpot.xz * 0.5 + vSpot.y * 0.4));`,
    );
  };
  m.customProgramCacheKey = () => "facade";
  return m;
}
