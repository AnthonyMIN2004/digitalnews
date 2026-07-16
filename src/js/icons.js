const SVGNS = "http://www.w3.org/2000/svg";

const ICON = {
  sun:    ["M12 8a4 4 0 100 8 4 4 0 000-8z", "M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5 5l1.6 1.6M17.4 17.4L19 19M19 5l-1.6 1.6M6.6 17.4L5 19"],
  moon:   ["M20 14.5A8.5 8.5 0 019.5 4a7 7 0 1010.5 10.5z"],
  cloud:  ["M6.5 19a4.5 4.5 0 01-.6-8.96A6 6 0 0117.6 12.1 3.8 3.8 0 0116.8 19z"],
  partly: ["M17 2.6v1.8", "M21.4 7h-1.8", "M19.9 4.1l-1.3 1.3", "M14.5 5.6a3.4 3.4 0 013.3 3.3", "M6.5 20a4.5 4.5 0 01-.6-8.96A6 6 0 0117.6 13.1 3.8 3.8 0 0116.8 20z"],
  fog:    ["M4 9h16", "M2.5 13h19", "M5 17h14"],
  rain:   ["M6.5 15a4.5 4.5 0 01-.6-8.96A6 6 0 0117.6 8.1 3.8 3.8 0 0116.8 15z", "M8 18l-1 3.2", "M12.5 18l-1 3.2", "M17 18l-1 3.2"],
  snow:   ["M6.5 15a4.5 4.5 0 01-.6-8.96A6 6 0 0117.6 8.1 3.8 3.8 0 0116.8 15z", "M8 18.6h.01", "M12.6 18.6h.01", "M17 18.6h.01", "M10.3 21.4h.01", "M14.8 21.4h.01"],
  storm:  ["M6.5 14a4.5 4.5 0 01-.6-8.96A6 6 0 0117.6 7.1 3.8 3.8 0 0116.8 14z", "M13 13.5l-2.6 4.7h3.2L11.5 23"],
  up:     ["M5 1.5l4 6.5H1z"],
  down:   ["M5 8.5L1 2h8z"],
};

export function icon(name, opts = {}) {
  const svg = document.createElementNS(SVGNS, "svg");
  const filled = name === "up" || name === "down";
  svg.setAttribute("viewBox", filled ? "0 0 10 10" : "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("fill", filled ? "currentColor" : "none");
  if (!filled) {
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", opts.sw || "1.7");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
  }
  for (const d of ICON[name]) {
    const p = document.createElementNS(SVGNS, "path");
    p.setAttribute("d", d);
    svg.appendChild(p);
  }
  return svg;
}
