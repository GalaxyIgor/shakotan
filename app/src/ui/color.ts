/** Tom de 0 a 360; saturação e brilho de 0 a 1. */
export type Hsv = { h: number; s: number; v: number };

export function toHsv(hex: string): Hsv {
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const v = Math.max(r, g, b);
  const d = v - Math.min(r, g, b);
  const h = !d ? 0 : v === r ? ((g - b) / d + 6) % 6 : v === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s: v ? d / v : 0, v };
}

export function toHex({ h, s, v }: Hsv): string {
  const channel = (n: number) => {
    const k = (n + h / 60) % 6;
    return Math.round((v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255);
  };
  return [5, 3, 1].map((n) => channel(n).toString(16).padStart(2, "0")).join("");
}

/** Código digitado ou colado: com ou sem #, com 3 ou 6 dígitos. */
export function readHex(text: string): string | null {
  const t = text.trim().replace(/^#/, "").toLowerCase();
  if (/^[0-9a-f]{6}$/.test(t)) return t;
  return /^[0-9a-f]{3}$/.test(t) ? [...t].map((c) => c + c).join("") : null;
}
