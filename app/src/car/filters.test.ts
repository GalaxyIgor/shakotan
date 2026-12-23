import { vi } from "vitest";
import { useFilters } from "./filters";

afterEach(() => vi.unstubAllGlobals());

test("cada filtro liga sozinho e é guardado com o próprio nome", () => {
  const kept: Record<string, string> = {};
  vi.stubGlobal("window", { localStorage: { getItem: (k: string) => kept[k] ?? null, setItem: (k: string, v: string) => (kept[k] = v) } });
  useFilters.setState({ depth: false, blur: false });
  useFilters.getState().toggle("depth");
  expect([useFilters.getState().depth, useFilters.getState().blur]).toEqual([true, false]);
  expect(kept).toEqual({ "shakotan.filtro-foco": "1" });
  useFilters.getState().toggle("blur");
  useFilters.getState().toggle("depth");
  expect([useFilters.getState().depth, useFilters.getState().blur]).toEqual([false, true]);
  expect(kept).toEqual({ "shakotan.filtro-foco": "0", "shakotan.borrao": "1" });
});
