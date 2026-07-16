/* ---------- 07 · 市場 ---------- */

import { SRC } from "../config.js";
import { el, clear, money } from "../dom.js";
import { getJSON } from "../net.js";
import { icon } from "../icons.js";
import { countStories } from "../layout.js";

function tile(label, value, changePct) {
  const box = el("div", "tile");
  box.appendChild(el("p", "tile-label", label));
  box.appendChild(el("p", "tile-value", value));
  const ch = el("p", "tile-change");
  if (changePct === null || changePct === undefined || Number.isNaN(changePct)) {
    ch.classList.add("flat");
    ch.appendChild(document.createTextNode("—"));
  } else {
    const dirUp = changePct >= 0;
    ch.classList.add(dirUp ? "up" : "down");
    ch.appendChild(icon(dirUp ? "up" : "down"));
    ch.appendChild(document.createTextNode(
      (dirUp ? "+" : "") + changePct.toFixed(changePct >= 10 || changePct <= -10 ? 1 : 2) + "%"));
  }
  box.appendChild(ch);
  return box;
}

export async function fillMarkets() {
  const body = document.getElementById("body-markets");
  const start = new Date(Date.now() - 5 * 86400000).toISOString().slice(0, 10);
  const end = new Date().toISOString().slice(0, 10);
  const fxUrl = `https://api.frankfurter.app/${start}..${end}?from=USD&to=JPY,EUR,GBP`;

  const [coins, fx] = await Promise.allSettled([getJSON(SRC.coins), getJSON(fxUrl)]);
  if (coins.status === "rejected" && fx.status === "rejected") throw coins.reason;

  clear(body);
  const grid = el("div", "tiles");

  if (coins.status === "fulfilled") {
    const c = coins.value;
    for (const [id, label] of [["bitcoin", "ビットコイン"], ["ethereum", "イーサリアム"], ["solana", "ソラナ"]]) {
      if (!c[id]) continue;
      grid.appendChild(tile(label, "¥" + money.format(c[id].jpy), c[id].jpy_24h_change));
    }
  }

  if (fx.status === "fulfilled") {
    const days = Object.keys(fx.value.rates).sort();
    const first = fx.value.rates[days[0]], last = fx.value.rates[days[days.length - 1]];

    // APIがUSD基準なのでユーロ円・ポンド円はUSD経由で換算
    const cross = (r, code) => (r.JPY && r[code]) ? r.JPY / r[code] : null;
    const pairs = [
      ["ドル円", last.JPY, first.JPY],
      ["ユーロ円", cross(last, "EUR"), cross(first, "EUR")],
      ["ポンド円", cross(last, "GBP"), cross(first, "GBP")],
    ];
    for (const [label, now, before] of pairs) {
      if (!now) continue;
      const pct = before ? ((now - before) / before) * 100 : null;
      grid.appendChild(tile(label, now.toFixed(2) + "円", pct));
    }
  }

  body.appendChild(grid);
  countStories(grid.children.length);
}
