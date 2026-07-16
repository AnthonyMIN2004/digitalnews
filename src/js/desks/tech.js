/* ---------- 05 · テクノロジー ---------- */

import { SRC } from "../config.js";
import { el, clear, plain, hostOf, compact, timeAgo } from "../dom.js";
import { getJSON } from "../net.js";
import { jaTranslate } from "../feed.js";
import { storyRow, brief } from "../layout.js";

export async function fillTech() {
  const body = document.getElementById("body-tech");
  const j = await getJSON(SRC.hn);
  const hits = (j.hits || []).sort((a, b) => b.points - a.points).slice(0, 8);

  // 見出しをまとめて和訳する。訳せなかった行は原文のまま載せる。
  const titles = await Promise.all(hits.map((h) =>
    jaTranslate(plain(h.title, 200)).catch(() => plain(h.title, 140))));

  clear(body);
  const grid = el("div", "stories");
  hits.forEach((h, i) => {
    const link = h.url || "https://news.ycombinator.com/item?id=" + h.objectID;
    grid.appendChild(storyRow({
      title: titles[i],
      tooltip: "原題: " + plain(h.title, 200),
      href: link,
      meta: (hostOf(link) ? hostOf(link) + " · " : "") +
        "コメント" + compact.format(h.num_comments || 0) + "件 · " + timeAgo(h.created_at_i * 1000),
      score: compact.format(h.points || 0),
      scoreLabel: "点",
    }));
  });
  body.appendChild(grid);
  if (hits[0]) brief("tech", titles[0]);
}
