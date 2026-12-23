import { readFileSync } from "node:fs";
import { CARS } from "../../cars";
import { BOX } from "./filters";

/** O quanto as peças do modelo, fechadas, se afastam do centro do carro. */
function reach(model: string) {
  const file = readFileSync(`public/models/${model}`);
  const { nodes, meshes, accessors } = JSON.parse(file.subarray(20, 20 + file.readUInt32LE(12)).toString());
  const far = [0, 0, 0];
  for (const { mesh, translation: t = [0, 0, 0] } of nodes)
    if (mesh !== undefined)
      for (const { attributes } of meshes[mesh].primitives) {
        const { min, max } = accessors[attributes.POSITION];
        for (const i of [0, 1, 2]) far[i] = Math.max(far[i], Math.abs(min[i] + t[i]), Math.abs(max[i] + t[i]));
      }
  return far;
}

test.each(CARS.map((car) => [car.name, car] as const))("%s: a caixa dos filtros guarda o carro inteiro, com qualquer kit e as portas abertas", (_, car) => {
  const [x, y, z] = reach(car.model);
  // porta aberta passa cerca de um metro da lateral; capô e tampa sobem quase isso
  expect(BOX[0]).toBeGreaterThan(x + 1);
  expect(BOX[1]).toBeGreaterThan(y + 0.8);
  expect(BOX[2]).toBeGreaterThan(z + 0.3);
});
