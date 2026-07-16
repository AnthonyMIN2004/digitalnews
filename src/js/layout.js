/* ==========================================================================
   共通の組版部品
   ========================================================================== */

import { el, clear } from "./dom.js";

let STORIES = 0;

export function countStories(n = 1) { STORIES += n; }
export function storyCount() { return STORIES; }

// 記事一行：見出し＋メタ行。右側にサムネイルか「注目度」の数字を置く。
// すべて配信元への本物のリンク。
// Builds one clickable story row
export function storyRow(o) {
  const a = el("a", "story" + (o.big ? " story--big" : ""));
  a.href = o.href;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  if (o.tooltip) a.title = o.tooltip;

  const head = el("div");
  if (o.tag) head.appendChild(el("span", "tag", o.tag));
  head.appendChild(el("h3", "story-title", o.title));
  a.appendChild(head);

  if (o.meta) {
    const p = el("p", "story-meta");
    if (o.metaStrong) { p.appendChild(el("b", null, o.metaStrong)); p.appendChild(document.createTextNode(" · ")); }
    p.appendChild(document.createTextNode(o.meta));
    a.appendChild(p);
  }

  if (o.thumb) {
    const img = el("img", "story-thumb");
    img.src = o.thumb; img.alt = ""; img.loading = "lazy";
    img.width = 92; img.height = 68;
    img.addEventListener("error", () => img.remove());
    a.appendChild(img);
  } else if (o.score) {
    const s = el("div", "story-score", o.score);
    s.appendChild(el("small", null, o.scoreLabel || ""));
    a.appendChild(s);
  }

  countStories();
  return a;
}

export function deadDesk(bodyEl, name) {
  clear(bodyEl);
  bodyEl.appendChild(el("p", "desk-dead",
    `${name}は本日、通信障害のため休載します。あすの版で再開の見込みです。`));
}

const BRIEF = new Map();
const BRIEF_ORDER = [
  ["domestic", "国内"], ["world", "国際"], ["attention", "注目度"],
  ["tech", "テック"], ["net", "ネット"], ["gaming", "ゲーム"],
  ["anime", "アニメ"], ["movies", "映画"], ["music", "音楽"], ["sports", "スポーツ"],
];

export function brief(id, line) { BRIEF.set(id, line); }

export function renderBrief() {
  const list = document.getElementById("brief-list");
  clear(list);
  let any = false;
  for (const [id, label] of BRIEF_ORDER) {
    const line = BRIEF.get(id);
    if (!line) continue;
    any = true;
    const li = document.createElement("li");
    const a = el("a");
    a.href = "#" + id;
    a.appendChild(el("span", "brief-desk", label));
    a.appendChild(el("span", "brief-line", line));
    li.appendChild(a);
    list.appendChild(li);
  }
  if (!any) list.appendChild(el("li", "brief-wait", "本日は電波が静かです。再読み込みでもう一度お試しください。"));
}
