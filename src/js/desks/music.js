/* ---------- 11 · 音楽（Apple Music 日本） ---------- */

import { SRC } from "../config.js";
import { el, clear, plain, httpsUrl } from "../dom.js";
import { getJSON } from "../net.js";
import { countStories, brief } from "../layout.js";

export async function fillMusic() {
  const body = document.getElementById("body-music");
  const j = await getJSON(SRC.music);
  const songs = ((j.feed && j.feed.results) || []).slice(0, 10);
  if (!songs.length) throw new Error("チャートが空");
  clear(body);
  const ol = el("ol", "chart");
  songs.forEach((s, i) => {
    const li = document.createElement("li");
    const a = el("a");
    a.href = s.url; a.target = "_blank"; a.rel = "noopener noreferrer";
    a.appendChild(el("span", "chart-rank", i + 1));
    const art = httpsUrl(s.artworkUrl100);
    if (art) {
      const img = el("img");
      img.src = art; img.alt = ""; img.loading = "lazy";
      img.width = 56; img.height = 56;
      a.appendChild(img);
    } else {
      a.appendChild(el("span"));
    }
    const t = el("span");
    t.appendChild(el("span", "chart-song", plain(s.name, 50)));
    t.appendChild(document.createElement("br"));
    t.appendChild(el("span", "chart-artist", plain(s.artistName, 50)));
    a.appendChild(t);
    li.appendChild(a);
    ol.appendChild(li);
    countStories();
  });
  body.appendChild(ol);
  brief("music", "「" + plain(songs[0].name, 40) + "」（" +
    plain(songs[0].artistName, 30) + "）が首位");
}
