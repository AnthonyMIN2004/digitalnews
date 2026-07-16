/* ---------- 01 · 一面トップ ---------- */

import { el, clear, plain, timeAgo } from "../dom.js";
import { ogImage } from "../feed.js";
import { DATE_LINE } from "../edition.js";
import { countStories } from "../layout.js";
import { domesticFeedP } from "./nhk-shared.js";

export async function fillFront() {
  const box = document.getElementById("front-lead");
  const items = await domesticFeedP;
  const lead = items[0];
  clear(box);

  const a = el("a");
  a.href = lead.link; a.target = "_blank"; a.rel = "noopener noreferrer";
  a.appendChild(el("p", "lead-kicker", "一面トップ · " + DATE_LINE));
  a.appendChild(el("h2", "lead-title", plain(lead.title, 100)));
  const stand = plain(lead.description, 200);
  if (stand) a.appendChild(el("p", "lead-stand", stand));
  const when = lead.pubDate ? timeAgo(Date.parse(lead.pubDate)) : "";
  a.appendChild(el("p", "lead-meta", "NHK 主要ニュース" + (when ? " · " + when : "")));

  box.appendChild(a);
  countStories();

  ogImage(lead.link).then((src) => {
    if (!src) return;
    const fig = el("figure", "lead-figure");
    const img = el("img");
    img.src = src; img.alt = ""; img.loading = "eager";
    img.addEventListener("error", () => fig.remove());
    fig.appendChild(img);
    a.appendChild(fig);
  });
}
