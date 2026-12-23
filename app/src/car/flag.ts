/** Chave de liga e desliga guardada no aparelho. */
export function savedFlag(key: string): boolean {
  try {
    return window.localStorage.getItem(key) === "1";
  } catch {
    return false; // navegação privada pode proibir a leitura
  }
}
export function saveFlag(key: string, on: boolean): void {
  try {
    window.localStorage.setItem(key, on ? "1" : "0");
  } catch {
    // sem permissão: vale só até fechar a página
  }
}
