import { PAINTS, RIMS } from "../build/tune";
import { readHex, toHex, toHsv } from "./color";

test("cor vai e volta sem mudar", () => {
  for (const { hex } of [...PAINTS, ...RIMS]) expect(toHex(toHsv(hex))).toBe(hex);
  for (const hex of ["000000", "ffffff", "ff0000", "00ff00", "0000ff", "1746b4", "123456"]) expect(toHex(toHsv(hex))).toBe(hex);
});
test("tom 360 é o mesmo vermelho do 0", () => {
  expect(toHex({ h: 360, s: 1, v: 1 })).toBe("ff0000");
});
test("aceita o código com ou sem #, curto ou longo", () => {
  expect(readHex("#1746B4")).toBe("1746b4");
  expect(readHex(" f0a ")).toBe("ff00aa");
  for (const bad of ["", "12", "12345", "gggggg"]) expect(readHex(bad)).toBeNull();
});
