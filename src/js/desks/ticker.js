/* ---------- 電光板（検索急上昇） ---------- */

import { SRC } from "../config.js";
import { el, clear, plain } from "../dom.js";
import { getFeed } from "../feed.js";

export async function fillTicker() {
  const track = document.getElementById("ticker-track");
  const items = (await getFeed(SRC.trends)).slice(0, 14);
  if (!items.length) throw new Error("電波が静か");
  clear(track);
  const words = items.map((it) => plain(it.title, 24));
  [...words, ...words].forEach((w, i) => {   // 継ぎ目なく流すため二周ぶん並べる
    if (i > 0) track.appendChild(el("span", "ticker-sep", "●"));
    const wrap = el("span", "ticker-item");
    const a = el("a", null, w);
    a.href = "https://www.google.com/search?q=" + encodeURIComponent(w);
    a.target = "_blank"; a.rel = "noopener noreferrer";
    wrap.appendChild(a);
    track.appendChild(wrap);
  });
  track.style.setProperty("--wire-time", Math.max(40, words.length * 5) + "s");
}
