/* ---------- 10 · 映画（iTunes Japan チャート） ---------- */

import { SRC } from "../config.js";
import { el, clear, plain, httpsUrl } from "../dom.js";
import { getJSON } from "../net.js";
import { countStories, brief } from "../layout.js";

export async function fillMovies() {
  const body = document.getElementById("body-movies");
  const j = await getJSON(SRC.movies);
  let entries = (j.feed && j.feed.entry) || [];
  if (!Array.isArray(entries)) entries = [entries];
  entries = entries.slice(0, 10);
  if (!entries.length) throw new Error("チャートが空");

  clear(body);
  const ol = el("ol", "chart");
  entries.forEach((e, i) => {
    const li = document.createElement("li");
    const a = el("a");
    a.href = (e.id && e.id.label) || "#";
    a.target = "_blank"; a.rel = "noopener noreferrer";
    a.appendChild(el("span", "chart-rank", i + 1));
    const imgs = e["im:image"] || [];
    const art = httpsUrl(imgs.length ? imgs[imgs.length - 1].label : null);
    if (art) {
      const img = el("img");
      img.src = art; img.alt = ""; img.loading = "lazy";
      img.width = 56; img.height = 56;
      a.appendChild(img);
    } else {
      a.appendChild(el("span"));
    }
    const t = el("span");
    t.appendChild(el("span", "chart-song", plain(e["im:name"] && e["im:name"].label, 50)));
    t.appendChild(document.createElement("br"));
    const sub = (e["im:releaseDate"] && e["im:releaseDate"].attributes && e["im:releaseDate"].attributes.label) ||
      (e.category && e.category.attributes && e.category.attributes.label) || "";
    t.appendChild(el("span", "chart-artist", plain(sub, 40)));
    a.appendChild(t);
    li.appendChild(a);
    ol.appendChild(li);
    countStories();
  });
  body.appendChild(ol);
  brief("movies", "「" + plain(entries[0]["im:name"] && entries[0]["im:name"].label, 40) + "」がチャート首位");
}
