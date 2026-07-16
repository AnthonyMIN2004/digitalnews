/* ---------- 08 · ゲーム（4Gamer） ---------- */

import { SRC } from "../config.js";
import { el, clear, plain, timeAgo } from "../dom.js";
import { getFeed } from "../feed.js";
import { storyRow, brief } from "../layout.js";

export async function fillGaming() {
  const body = document.getElementById("body-gaming");
  const items = (await getFeed(SRC.gaming)).slice(0, 8);
  clear(body);
  const grid = el("div", "stories");
  items.forEach((it) => {
    grid.appendChild(storyRow({
      title: plain(it.title, 90),
      href: it.link,
      metaStrong: "4Gamer",
      meta: (it.pubDate ? timeAgo(Date.parse(it.pubDate)) : ""),
    }));
  });
  body.appendChild(grid);
  if (items[0]) brief("gaming", plain(items[0].title, 60));
}
