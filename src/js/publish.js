/* ==========================================================================
   発行
   ========================================================================== */

import { el, clear, money } from "./dom.js";
import { NOW, EDITION_NO, EDITION_NAME } from "./edition.js";
import { deadDesk, renderBrief, storyCount } from "./layout.js";

import { fillFront } from "./desks/front.js";
import { fillDomestic } from "./desks/domestic.js";
import { fillWorld } from "./desks/world.js";
import { fillAttention } from "./desks/attention.js";
import { fillTech } from "./desks/tech.js";
import { fillNet } from "./desks/netbuzz.js";
import { fillMarkets } from "./desks/markets.js";
import { fillGaming } from "./desks/gaming.js";
import { fillAnime } from "./desks/anime.js";
import { fillMovies } from "./desks/movies.js";
import { fillMusic } from "./desks/music.js";
import { fillSports } from "./desks/sports.js";
import { fillSky } from "./desks/sky.js";
import { fillTicker } from "./desks/ticker.js";

export async function publish() {
  const desks = [
    ["一面", "front-lead", fillFront],
    ["国内面", "body-domestic", fillDomestic],
    ["国際面", "body-world", fillWorld],
    ["注目度指数", "body-attention", fillAttention],
    ["テクノロジー面", "body-tech", fillTech],
    ["ネットの話題面", "body-net", fillNet],
    ["市場面", "body-markets", fillMarkets],
    ["ゲーム面", "body-gaming", fillGaming],
    ["アニメ面", "body-anime", fillAnime],
    ["映画面", "body-movies", fillMovies],
    ["音楽面", "body-music", fillMusic],
    ["スポーツ面", "body-sports", fillSports],
    ["空もよう欄", "body-sky", fillSky],
    ["電光板", "ticker-track", fillTicker],
  ];

  // 面ごとに独立して走らせる。どれかコケても他の面は出す
  const results = await Promise.allSettled(desks.map(([, , fn]) => fn()));

  const missed = [];
  results.forEach((r, i) => {
    if (r.status === "rejected") {
      missed.push(desks[i][0]);
      const bodyEl = document.getElementById(desks[i][1]);
      if (desks[i][0] === "電光板") {
        clear(bodyEl);
        bodyEl.appendChild(el("span", "ticker-item", "本日の電波は静かです。"));
      } else if (bodyEl) {
        deadDesk(bodyEl, desks[i][0]);
      }
      console.warn("休載:", desks[i][0], r.reason);
    }
  });

  renderBrief();

  const hh = String(NOW.getHours()).padStart(2, "0");
  const mm = String(NOW.getMinutes()).padStart(2, "0");
  document.getElementById("colophon-status").textContent =
    `第${money.format(EDITION_NO)}号 ${EDITION_NAME} · ${hh}時${mm}分 組版 · ` +
    `13の生信号から${storyCount()}本を掲載` +
    (missed.length ? ` · ${missed.join("・")}が休載` : " · 全面、通信良好");
}
