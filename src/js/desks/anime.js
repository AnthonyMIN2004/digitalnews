/* ---------- 09 · アニメ（今期） ---------- */

import { SRC } from "../config.js";
import { el, clear, plain, httpsUrl, compact } from "../dom.js";
import { getJSON } from "../net.js";
import { countStories, brief } from "../layout.js";

export async function fillAnime() {
  const body = document.getElementById("body-anime");
  const j = await getJSON(SRC.anime);
  const shows = (j.data || [])
    .filter((a) => a.members)
    .sort((a, b) => b.members - a.members)
    .slice(0, 8);
  clear(body);
  const grid = el("div", "cards");
  shows.forEach((s) => {
    const a = el("a", "card");
    a.href = s.url; a.target = "_blank"; a.rel = "noopener noreferrer";
    const src = httpsUrl(s.images && s.images.webp && s.images.webp.large_image_url) ||
                httpsUrl(s.images && s.images.jpg && s.images.jpg.image_url);
    if (src) {
      const img = el("img");
      img.src = src; img.alt = ""; img.loading = "lazy";
      a.appendChild(img);
    }
    a.appendChild(el("p", "card-title", plain(s.title_japanese || s.title, 50)));
    const meta = el("p", "card-meta");
    if (s.score) { meta.appendChild(el("b", null, "★ " + s.score.toFixed(2))); meta.appendChild(document.createTextNode(" · ")); }
    meta.appendChild(document.createTextNode(compact.format(s.members) + "人視聴"));
    a.appendChild(meta);
    grid.appendChild(a);
    countStories();
  });
  body.appendChild(grid);
  if (shows[0]) brief("anime", "「" + plain(shows[0].title_japanese || shows[0].title, 40) +
    "」が今期首位 — " + compact.format(shows[0].members) + "人が視聴中");
}
