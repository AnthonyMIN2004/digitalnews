/* ---------- 13 · 空もよう ---------- */

import { el, clear } from "../dom.js";
import { getJSON } from "../net.js";
import { icon } from "../icons.js";

const CITIES = [
  { name: "札幌", lat: 43.06, lon: 141.35 },
  { name: "仙台", lat: 38.27, lon: 140.87 },
  { name: "東京", lat: 35.68, lon: 139.77 },
  { name: "金沢", lat: 36.56, lon: 136.66 },
  { name: "名古屋", lat: 35.18, lon: 136.91 },
  { name: "大阪", lat: 34.69, lon: 135.5 },
  { name: "広島", lat: 34.39, lon: 132.46 },
  { name: "福岡", lat: 33.59, lon: 130.4 },
  { name: "那覇", lat: 26.21, lon: 127.68 },
];

function skyOf(code) {
  if (code === 0) return ["sun", "快晴"];
  if (code <= 2) return ["partly", "晴れ時々曇り"];
  if (code === 3) return ["cloud", "曇り"];
  if (code <= 48) return ["fog", "霧"];
  if (code <= 57) return ["rain", "霧雨"];
  if (code <= 67) return ["rain", "雨"];
  if (code <= 77) return ["snow", "雪"];
  if (code <= 82) return ["rain", "にわか雨"];
  if (code <= 86) return ["snow", "にわか雪"];
  return ["storm", "雷雨"];
}

export async function fillSky() {
  const body = document.getElementById("body-sky");
  const url = "https://api.open-meteo.com/v1/forecast?latitude=" + CITIES.map((c) => c.lat).join(",") +
    "&longitude=" + CITIES.map((c) => c.lon).join(",") +
    "&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=Asia%2FTokyo&forecast_days=1";
  const j = await getJSON(url);
  const list = Array.isArray(j) ? j : [j];
  clear(body);
  const grid = el("div", "sky");
  CITIES.forEach((c, i) => {
    const d = list[i] && list[i].daily;
    if (!d) return;
    const [ic, label] = skyOf(d.weather_code[0]);
    const cell = el("div", "sky-cell");
    cell.appendChild(el("p", "sky-city", c.name));
    cell.appendChild(icon(ic));
    cell.appendChild(el("p", "sky-cond", label));
    const t = el("p", "sky-temp");
    t.appendChild(el("span", "hi", Math.round(d.temperature_2m_max[0]) + "°"));
    t.appendChild(document.createTextNode(" / "));
    t.appendChild(el("span", "lo", Math.round(d.temperature_2m_min[0]) + "°"));
    cell.appendChild(t);
    grid.appendChild(cell);
  });
  body.appendChild(grid);
}
