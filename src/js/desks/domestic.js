/* ---------- 02 · 国内（NHK主要） ---------- */

import { el, clear, plain, timeAgo } from "../dom.js";
import { lateThumb } from "../feed.js";
import { storyRow, brief } from "../layout.js";
import { domesticFeedP } from "./nhk-shared.js";

export async function fillDomestic() {
  const body = document.getElementById("body-domestic");
  const items = (await domesticFeedP).slice(1, 9);
  clear(body);
  const grid = el("div", "stories");
  items.forEach((it, i) => {
    const row = storyRow({
      title: plain(it.title, 90),
      href: it.link,
      big: i < 2,
      metaStrong: "NHK",
      meta: (i < 2 && it.description ? plain(it.description, 60) + " · " : "") +
        (it.pubDate ? timeAgo(Date.parse(it.pubDate)) : ""),
    });
    grid.appendChild(row);
    if (i < 2) lateThumb(row, it.link);
  });
  body.appendChild(grid);
  if (items[0]) brief("domestic", plain(items[0].title, 60));
}
