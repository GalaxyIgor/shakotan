import { failureText } from "./failure";

test("arquivo que não chegou fala de conexão", () => {
  expect(failureText(new Error("Could not load /models/gtr.glb: 404"))).toMatch(/conexão/);
});
test("navegador sem 3D não culpa a conexão", () => {
  const t = failureText(new Error("THREE.WebGLRenderer: Error creating WebGL context."));
  expect(t).toMatch(/navegador/);
  expect(t).not.toMatch(/conexão/);
});
test("peça ausente diz qual", () => {
  expect(failureText(new Error("Peças ausentes no modelo 3D: fenders_lb"))).toMatch(/fenders_lb/);
});
test("erro desconhecido não inventa a causa", () => {
  expect(failureText(new Error("x is undefined"))).not.toMatch(/conexão|navegador/);
});
