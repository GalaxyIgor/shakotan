import type { MeshStandardMaterial } from "three";
import type { Pose } from "./timeline";

/** O que está aceso: a frente e a traseira têm interruptores separados. */
export type Lights = Record<keyof Pose["lamps"], boolean>;
export const LIGHTS_OFF: Lights = { headlights: false, taillights: false };

type Glow = {
  lamp: keyof Pose["lamps"];
  color: string;
  /** Brilho apagada (sobra um resto, só para o LED não virar um tubo morto) e acesa. */
  off: number;
  on: number;
  /** Quanto a luz se concentra na parte virada para quem olha: tubos de LED pouco, projetores muito. */
  focus: number;
};
/** Materiais do modelo que acendem. O azul é forte de propósito: o miolo do tubo estoura para branco e o halo em volta fica azul, como neon. O vermelho fica perto de 1: mais forte, a revelação da imagem o torna salmão. */
const GLOW: Record<string, Glow> = {
  led_white: { lamp: "headlights", color: "#1f7dff", off: 0.15, on: 30, focus: 0.3 },
  projector: { lamp: "headlights", color: "#b4d2ff", off: 0, on: 9, focus: 26 },
  // fundo do farol do R34: a cuba inteira clareia, com o miolo mais forte
  reflector: { lamp: "headlights", color: "#b4d2ff", off: 0, on: 14, focus: 2.5 },
  chrome_light: { lamp: "headlights", color: "#6fa8ff", off: 0, on: 16, focus: 12 },
  amber: { lamp: "headlights", color: "#ff6a00", off: 0, on: 0.7, focus: 1 },
  led_red: { lamp: "taillights", color: "#ff0200", off: 0.08, on: 1.6, focus: 0.6 },
  RedLights: { lamp: "taillights", color: "#ff0500", off: 0, on: 1.3, focus: 0.5 },
  marker_red: { lamp: "taillights", color: "#ff0500", off: 0, on: 1.1, focus: 1 },
};

/** Prepara as luzes e devolve o interruptor delas. */
export function wireLamps(materials: Map<string, MeshStandardMaterial>) {
  const lit = Object.entries(GLOW).flatMap(([name, glow]) => {
    const m = materials.get(name);
    if (!m) return [];
    m.emissive.set(glow.color);
    m.emissiveMap = null;
    m.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        totalEmissiveRadiance *= mix(0.05, 1.0, pow(abs(dot(normal, normalize(vViewPosition))), ${glow.focus.toFixed(1)}));`,
      );
    };
    m.customProgramCacheKey = () => `lamp-${glow.focus}`;
    return [{ m, glow }];
  });
  // bulbos de fábrica: vidro escuro, e não chapa cromada
  const bulb = materials.get("chrome_light");
  if (bulb) Object.assign(bulb, { map: null, metalnessMap: null, roughnessMap: null, metalness: 0.2, roughness: 0.06 }).color.set("#1b1f27");
  // lente transparente: só o reflexo dela aparece. Com cor clara, embaçava o miolo
  materials.get("lens")?.color.set("#06080b");
  // lente vermelha das lanternas de fábrica: como metal quase transparente, ela sumia
  const red = materials.get("RedightGlass");
  if (red) Object.assign(red, { metalness: 0, roughness: 0.05, opacity: 0.38 }).color.set("#c00806");

  // o LED apagado é um plástico escuro: claro, ele se somava à luz e desbotava o vermelho
  materials.get("led_red")?.color.set("#4a0505");

  return (lights: Lights, lamps: Pose["lamps"]) => {
    for (const { m, glow } of lit) m.emissiveIntensity = (lights[glow.lamp] ? glow.on : glow.off) * lamps[glow.lamp];
  };
}
