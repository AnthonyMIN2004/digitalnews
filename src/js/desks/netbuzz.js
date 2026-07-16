/* ---------- 06 · ネットの話題 ---------- */

import { SRC } from "../config.js";
import { el, clear, plain, hostOf, compact } from "../dom.js";
import { getFeed } from "../feed.js";
import { storyRow, brief } from "../layout.js";

export async function fillNet() {
  const body = document.getElementById("body-net");
  const items = (await getFeed(SRC.net)).slice(0, 8);
  clear(body);
  const grid = el("div", "stories");
  items.forEach((it) => {
    grid.appendChild(storyRow({
      title: plain(it.title, 90),
      href: it.link,
      metaStrong: hostOf(it.link),
      meta: plain(it.description, 60) || "いま日本のネットで読まれています",
      score: it.bookmarks ? compact.format(it.bookmarks) : "急上昇",
      scoreLabel: it.bookmarks ? "ブクマ" : "",
    }));
  });
  body.appendChild(grid);
  if (items[0]) brief("net", plain(items[0].title, 60));
}
