/** Ícones de traço, 24x24. Só aparecem em tela de celular, fora a engrenagem; o texto do botão continua sendo o nome dele. */
const circle = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;

const PATHS = {
  garage: "M3 21V9l9-5 9 5v12 M7 21v-8h10v8 M7 17h10",
  track: "M5 21V4 M5 4h14l-3 4 3 4H5",
  meet: `${circle(9, 8, 3)} M3 20c0-4 2.5-6 6-6s6 2 6 6 M16 5.5a3 3 0 0 1 0 5.5 M18 14.5c2 1 3 3 3 5.5`,
  tokyo: "M4 21V9h6 M10 21V3h6v18 M16 12h4v9 M2 21h20 M13 7v.01 M13 11v.01",
  start: "M4 9V4h5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5",
  front: "M5 11l2-5h10l2 5 M3 11h18v6H3z M6 17v2 M18 17v2 M6 14h2 M16 14h2",
  side: `M5 16H2v-3l4-1 3-4h6l4 4 3 1v3h-3 M9 16h6 ${circle(7, 16.5, 2)} ${circle(17, 16.5, 2)}`,
  rear: "M5 11l2-5h10l2 5 M3 11h18v6H3z M6 17v2 M18 17v2 M6 13.5h12",
  rest: "M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z",
  headlights: "M14 5c-6 0-10 3-10 7s4 7 10 7z M17 8h4 M17 12h4 M17 16h4",
  taillights: "M5 8h14l-2 8H7z M12 8v8 M2 6l2 1 M22 6l-2 1 M2 13h1.5 M22 13h-1.5",
  original: `M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z ${circle(12, 12, 3)}`,
  undo: "M9 7l-5 5 5 5 M4 12h10a6 6 0 0 1 6 6",
  list: "M9 6h11 M9 12h11 M9 18h11 M4 6h.01 M4 12h.01 M4 18h.01",
  kit: "M15 4a5 5 0 0 0-4.6 6.9L4 17.3 6.7 20l6.4-6.4A5 5 0 0 0 20 9l-3 3-4-1-1-4 3-3z",
  wheels: `${circle(12, 12, 9)} ${circle(12, 12, 2.5)} M12 3v6.5 M12 14.5V21 M3 12h6.5 M14.5 12H21`,
  stance: "M12 3v10 M8 9l4 4 4-4 M3 17h18 M7 21h10",
  paint: "M12 3s7 7.5 7 12a7 7 0 0 1-14 0c0-4.5 7-12 7-12z",
  gear: `${circle(12, 12, 3)} ${circle(12, 12, 7)} M12 2v3 M12 19v3 M2 12h3 M19 12h3 M4.9 4.9L7 7 M17 17l2.1 2.1 M19.1 4.9L17 7 M7 17l-2.1 2.1`,
  exhaust: `M2 10h11v7H2z ${circle(17, 13.5, 3.5)} M20 8l2-2 M17 7V4`,
};

export type IconName = keyof typeof PATHS;

export const Icon = ({ name }: { name: IconName }) => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d={PATHS[name]} />
  </svg>
);
