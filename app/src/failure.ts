export function failureText(error: Error): string {
  const { message } = error;
  if (message.startsWith("Peças ausentes")) return message;
  if (message.startsWith("Could not load")) return "O arquivo 3D não chegou. Confira a conexão e tente outra vez.";
  if (/webgl/i.test(message)) return "Este navegador não conseguiu iniciar o 3D. Atualize-o, ative a aceleração de vídeo ou abra em outro aparelho.";
  return "Algo falhou ao montar a cena 3D. Tente outra vez.";
}
