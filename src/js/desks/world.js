/* ---------- 03 · 国際（NHK国際） ---------- */

import { SRC } from "../config.js";
import { el, clear, plain, timeAgo } from "../dom.js";
import { getFeed, lateThumb } from "../feed.js";
import { storyRow, brief } from "../layout.js";

export async function fillWorld() {
  const body = document.getElementById("body-world");
  const items = (await getFeed(SRC.world)).slice(0, 8);
  clear(body);
  const grid = el("div", "stories");
  items.forEach((it, i) => {
    const row = storyRow({
      title: plain(it.title, 90),
      href: it.link,
      big: i < 2,
      metaStrong: "NHK国際",
      meta: (i < 2 && it.description ? plain(it.description, 60) + " · " : "") +
        (it.pubDate ? timeAgo(Date.parse(it.pubDate)) : ""),
    });
    grid.appendChild(row);
    if (i < 2) lateThumb(row, it.link);
  });
  body.appendChild(grid);
  if (items[0]) brief("world", plain(items[0].title, 60));
}
