/* ---------- 12 · スポーツ（NHK） ---------- */

import { SRC } from "../config.js";
import { el, clear, plain, timeAgo } from "../dom.js";
import { getFeed, lateThumb } from "../feed.js";
import { storyRow, brief } from "../layout.js";

export async function fillSports() {
  const body = document.getElementById("body-sports");
  const items = (await getFeed(SRC.sports)).slice(0, 6);
  clear(body);
  const grid = el("div", "stories");
  items.forEach((it, i) => {
    const row = storyRow({
      title: plain(it.title, 90),
      href: it.link,
      big: i < 2,
      metaStrong: "NHKスポーツ",
      meta: (it.pubDate ? timeAgo(Date.parse(it.pubDate)) : ""),
    });
    grid.appendChild(row);
    if (i < 2) lateThumb(row, it.link);
  });
  body.appendChild(grid);
  if (items[0]) brief("sports", plain(items[0].title, 60));
}
