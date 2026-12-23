import { Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, ShaderLib, UniformsUtils, type WebGLRenderer } from "three";
import { frontAt, revealable } from "./reveal";
import type { Shader } from "./shaders/glsl";

const shaderOf = ({ vertexShader, fragmentShader, uniforms }: (typeof ShaderLib)["physical"]) => ({ vertexShader, fragmentShader, uniforms: UniformsUtils.clone(uniforms) }) as unknown as Shader;

test("a linha vai do bico à traseira sem voltar e, no fim, sai do carro", () => {
  const path = Array.from({ length: 21 }, (_, i) => frontAt(i / 20));
  expect(path[0]).toBeGreaterThan(2.5);
  expect(frontAt(-0.3)).toBe(path[0]);
  expect(path[19]).toBeLessThan(-2.5);
  for (let i = 1; i < path.length; i++) expect(path[i]).toBeLessThan(path[i - 1]);
  expect(path[20]).toBeLessThan(-50);
});

test("cada material é preparado uma vez, com sombra, sem perder o shader que já tinha", () => {
  const shared = new MeshPhysicalMaterial();
  const before = vi.fn();
  shared.onBeforeCompile = before;
  shared.customProgramCacheKey = () => "tinta";
  const loose = new MeshStandardMaterial();
  const car = new Group().add(new Mesh(undefined, shared), new Mesh(undefined, shared));
  revealable(car, [loose]);
  revealable(car, [loose]); // de novo, como num recarregamento: não corta duas vezes
  for (const m of [shared, loose]) {
    const shader = shaderOf(ShaderLib.physical);
    m.onBeforeCompile(shader, {} as WebGLRenderer);
    expect(shader.fragmentShader.split("discard;").length - shaderOf(ShaderLib.physical).fragmentShader.split("discard;").length).toBe(1);
    expect(shader.uniforms.uFront).toBeTruthy();
  }
  expect(before).toHaveBeenCalledTimes(1);
  expect(shared.customProgramCacheKey()).toBe("reveal-reveal-tinta");
  const [a, b] = car.children as Mesh[];
  expect(a.customDepthMaterial).toBe(b.customDepthMaterial);
  a.customDepthMaterial!.onBeforeCompile(shaderOf(ShaderLib.depth as never), {} as WebGLRenderer);
});
