/* ==========================================================================
   SIGNAL — app.js
   One daily edition of the internet's attention, composed in the browser
   from thirteen live public sources. No key, no login, no tracking.

   SECURITY LAW: no .innerHTML for network data, ever. Every remote string
   is bound with document.createElement + .textContent. Inline SVG icons
   are built element-by-element with createElementNS from local constants.
   ========================================================================== */

"use strict";

/* ==========================================================================
   The wire room — endpoints
   ========================================================================== */

const SRC = {
  world:   "https://feeds.bbci.co.uk/news/world/rss.xml",
  trends:  "https://trends.google.com/trending/rss?geo=US",
  wiki:    null, // built per-date below
  hn:      "https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=12",
  social:  "https://mastodon.social/api/v1/trends/links?limit=12",
  games:   "https://lemmy.world/api/v3/post/list?community_name=games&sort=TopDay&limit=15",
  sports:  "https://feeds.bbci.co.uk/sport/rss.xml",
  coins:   "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana&vs_currencies=usd&include_24hr_change=true",
  anime:   "https://api.jikan.moe/v4/seasons/now?sfw=true&limit=10",
  music:   "https://rss.applemarketingtools.com/api/v2/us/music/most-played/10/songs.json",
  meteo:   null, // built from the city list below
};

const PROXIES = [
  (u) => "https://api.allorigins.win/raw?url=" + encodeURIComponent(u),
  (u) => "https://corsproxy.io/?url=" + encodeURIComponent(u),
];

const FETCH_TIMEOUT_MS = 14000;
const CACHE_TTL_MS = 10 * 60 * 1000;

/* ==========================================================================
   Small safe DOM shop
   ========================================================================== */

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }

function plain(raw, maxLen = 400) {
  const text = String(raw ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
  return text.length > maxLen ? text.slice(0, maxLen - 1) + "…" : text;
}

function hostOf(url) {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return ""; }
}

function httpsUrl(raw) {
  try {
    const u = new URL(String(raw).replace(/&amp;/g, "&"));
    return u.protocol === "https:" ? u.href : null;
  } catch { return null; }
}

const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const money = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

function timeAgo(ms) {
  const s = Math.max(0, (Date.now() - ms) / 1000);
  if (s < 3600) return Math.max(1, Math.round(s / 60)) + "m ago";
  if (s < 86400) return Math.round(s / 3600) + "h ago";
  return Math.round(s / 86400) + "d ago";
}

/* ---------- Inline SVG icons (local constants only) ---------- */

const SVGNS = "http://www.w3.org/2000/svg";

const ICON = {
  sun:    ["M12 8a4 4 0 100 8 4 4 0 000-8z", "M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5 5l1.6 1.6M17.4 17.4L19 19M19 5l-1.6 1.6M6.6 17.4L5 19"],
  moon:   ["M20 14.5A8.5 8.5 0 019.5 4a7 7 0 1010.5 10.5z"],
  cloud:  ["M6.5 19a4.5 4.5 0 01-.6-8.96A6 6 0 0117.6 12.1 3.8 3.8 0 0116.8 19z"],
  partly: ["M17 2.6v1.8", "M21.4 7h-1.8", "M19.9 4.1l-1.3 1.3", "M14.5 5.6a3.4 3.4 0 013.3 3.3", "M6.5 20a4.5 4.5 0 01-.6-8.96A6 6 0 0117.6 13.1 3.8 3.8 0 0116.8 20z"],
  fog:    ["M4 9h16", "M2.5 13h19", "M5 17h14"],
  rain:   ["M6.5 15a4.5 4.5 0 01-.6-8.96A6 6 0 0117.6 8.1 3.8 3.8 0 0116.8 15z", "M8 18l-1 3.2", "M12.5 18l-1 3.2", "M17 18l-1 3.2"],
  snow:   ["M6.5 15a4.5 4.5 0 01-.6-8.96A6 6 0 0117.6 8.1 3.8 3.8 0 0116.8 15z", "M8 18.6h.01", "M12.6 18.6h.01", "M17 18.6h.01", "M10.3 21.4h.01", "M14.8 21.4h.01"],
  storm:  ["M6.5 14a4.5 4.5 0 01-.6-8.96A6 6 0 0117.6 7.1 3.8 3.8 0 0116.8 14z", "M13 13.5l-2.6 4.7h3.2L11.5 23"],
  up:     ["M5 1.5l4 6.5H1z"],
  down:   ["M5 8.5L1 2h8z"],
};

function icon(name, opts = {}) {
  const svg = document.createElementNS(SVGNS, "svg");
  const filled = name === "up" || name === "down";
  svg.setAttribute("viewBox", filled ? "0 0 10 10" : "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("fill", filled ? "currentColor" : "none");
  if (!filled) {
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", opts.sw || "1.7");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
  }
  for (const d of ICON[name]) {
    const p = document.createElementNS(SVGNS, "path");
    p.setAttribute("d", d);
    svg.appendChild(p);
  }
  return svg;
}

/* ==========================================================================
   Network — timeout, proxy fallback, local archive cache
   ========================================================================== */

function cacheGet(key) {
  try {
    const hit = JSON.parse(localStorage.getItem("signal:" + key));
    if (hit && Date.now() - hit.t < CACHE_TTL_MS) return { fresh: true, j: hit.j };
    if (hit) return { fresh: false, j: hit.j };
  } catch { /* no archive */ }
  return null;
}

function cacheSet(key, j) {
  try { localStorage.setItem("signal:" + key, JSON.stringify({ t: Date.now(), j })); }
  catch { /* archive full; keep printing */ }
}

async function fetchText(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error("HTTP " + res.status);
    return await res.text();
  } finally { clearTimeout(timer); }
}

async function textViaAnyRoute(url, direct) {
  let lastErr = new Error("no route");
  const routes = direct ? [(u) => u, ...PROXIES] : [...PROXIES];
  for (const wrap of routes) {
    try {
      const text = await fetchText(wrap(url));
      if (text.length < 20) throw new Error("empty body");
      return text;
    } catch (err) { lastErr = err; }
  }
  throw lastErr;
}

async function getJSON(url, { direct = true } = {}) {
  const hit = cacheGet(url);
  if (hit && hit.fresh) return hit.j;
  try {
    const j = JSON.parse(await textViaAnyRoute(url, direct));
    cacheSet(url, j);
    return j;
  } catch (err) {
    if (hit) return hit.j;              // stale archive beats a blank page
    throw err;
  }
}

/* ---------- RSS / Atom → [{title, link, description, pubDate, thumbnail}] */

function childText(item, names) {
  for (const name of names) {
    const els = item.getElementsByTagName(name);
    if (els.length && els[0].textContent.trim()) return els[0].textContent.trim();
  }
  return "";
}

function parseFeed(xmlText) {
  const doc = new DOMParser().parseFromString(xmlText, "text/xml");
  if (doc.querySelector("parsererror")) throw new Error("XML parse error");
  return [...doc.querySelectorAll("item, entry")].map((it) => {
    let link = childText(it, ["link"]);
    if (!link) {
      const a = it.getElementsByTagName("link")[0];
      if (a && a.getAttribute("href")) link = a.getAttribute("href");
    }
    let thumbnail = "";
    const media = it.getElementsByTagName("media:thumbnail")[0] || it.getElementsByTagName("media:content")[0];
    if (media) thumbnail = media.getAttribute("url") || "";
    return {
      title: childText(it, ["title"]),
      link,
      description: childText(it, ["description", "summary"]),
      pubDate: childText(it, ["pubDate", "dc:date", "published", "updated"]),
      thumbnail,
    };
  }).filter((it) => it.title);
}

async function getFeed(url) {
  const key = "feed:" + url;
  const hit = cacheGet(key);
  if (hit && hit.fresh) return hit.j;
  try {
    const items = parseFeed(await textViaAnyRoute(url, false));
    if (!items.length) throw new Error("feed empty");
    cacheSet(key, items);
    return items;
  } catch (err) {
    if (hit) return hit.j;
    throw err;
  }
}

/* ==========================================================================
   Edition metadata
   ========================================================================== */

const NOW = new Date();
const EDITION_NO = Math.floor((NOW - new Date(2020, 0, 1)) / 86400000);
const IS_EVENING = NOW.getHours() >= 17 || NOW.getHours() < 5;
const EDITION_NAME = IS_EVENING ? "Evening Edition" : "Morning Edition";
const DATE_LINE = new Intl.DateTimeFormat("en-US", {
  weekday: "long", year: "numeric", month: "long", day: "numeric",
}).format(NOW);

function stampMasthead() {
  document.getElementById("m-date").textContent = DATE_LINE;
  document.getElementById("m-edition").textContent = EDITION_NAME;
  document.getElementById("m-no").textContent = "No. " + money.format(EDITION_NO);
}

/* ---------- Day ink / evening ink ---------- */

function applyTheme(mode) {
  document.documentElement.dataset.theme = mode;
  const btn = document.getElementById("theme-toggle");
  clear(btn);
  btn.appendChild(icon(mode === "dark" ? "sun" : "moon"));
}

function initTheme() {
  let mode;
  try { mode = localStorage.getItem("signal:theme"); } catch { /* private mode */ }
  if (mode !== "light" && mode !== "dark") {
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    mode = (prefersDark || IS_EVENING) ? "dark" : "light";
  }
  applyTheme(mode);
  document.getElementById("theme-toggle").addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(next);
    try { localStorage.setItem("signal:theme", next); } catch { /* fine */ }
  });
}

/* ==========================================================================
   Shared typesetting parts
   ========================================================================== */

let STORIES = 0;

// One story row: headline + meta line, with either a thumbnail or a score
// block on the right. Everything is a real link to the original source.
function storyRow(o) {
  const a = el("a", "story" + (o.big ? " story--big" : ""));
  a.href = o.href;
  a.target = "_blank";
  a.rel = "noopener noreferrer";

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

  STORIES++;
  return a;
}

function deadDesk(bodyEl, name) {
  clear(bodyEl);
  bodyEl.appendChild(el("p", "desk-dead",
    `The ${name} desk missed today's deadline. It returns in tomorrow's edition.`));
}

/* ---------- The Gist (front-page digest) ---------- */

const BRIEF = new Map();
const BRIEF_ORDER = [
  ["world", "World"], ["attention", "Attention"], ["tech", "Technology"],
  ["communities", "Communities"], ["gaming", "Gaming"], ["anime", "Anime"],
  ["screens", "Screens"], ["music", "Music"], ["sports", "Sports"],
];

function brief(id, line) { BRIEF.set(id, line); }

function renderBrief() {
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
  if (!any) list.appendChild(el("li", "brief-wait", "The wire was quiet today. Refresh to try again."));
}

/* ==========================================================================
   The desks
   ========================================================================== */

const worldFeedP = getFeed(SRC.world);   // shared by the front page and World

/* ---------- 01 · Front page lead ---------- */

async function fillFront() {
  const box = document.getElementById("front-lead");
  const items = await worldFeedP;
  const lead = items[0];
  clear(box);

  const a = el("a");
  a.href = lead.link; a.target = "_blank"; a.rel = "noopener noreferrer";
  a.appendChild(el("p", "lead-kicker", "Lead story · " + DATE_LINE));
  a.appendChild(el("h2", "lead-title", plain(lead.title, 160)));
  const stand = plain(lead.description, 260);
  if (stand) a.appendChild(el("p", "lead-stand", stand));
  const when = lead.pubDate ? timeAgo(Date.parse(lead.pubDate)) : "";
  a.appendChild(el("p", "lead-meta", "BBC World Service" + (when ? " · " + when : "")));

  const thumb = httpsUrl(lead.thumbnail);
  if (thumb) {
    const fig = el("figure", "lead-figure");
    const img = el("img");
    img.src = thumb.replace(/\/standard\/240\//, "/standard/976/"); // BBC serves wider cuts on the same path
    img.alt = ""; img.loading = "eager";
    img.addEventListener("error", () => { img.src = thumb; });
    fig.appendChild(img);
    a.appendChild(fig);
  }
  box.appendChild(a);
  STORIES++;
}

/* ---------- 02 · World ---------- */

async function fillWorld() {
  const body = document.getElementById("body-world");
  const items = (await worldFeedP).slice(1, 9);
  clear(body);
  const grid = el("div", "stories");
  items.forEach((it, i) => {
    grid.appendChild(storyRow({
      title: plain(it.title, 140),
      href: it.link,
      big: i < 2,
      meta: (it.pubDate ? timeAgo(Date.parse(it.pubDate)) : ""),
      metaStrong: "BBC",
      thumb: i < 2 ? httpsUrl(it.thumbnail) : null,
    }));
  });
  body.appendChild(grid);
  if (items[0]) brief("world", plain(items[0].title, 90));
}

/* ---------- 03 · The Attention Index (Wikipedia top reads) ---------- */

async function fillAttention() {
  const body = document.getElementById("body-attention");
  const d = new Date(Date.now() - 86400000); // pageviews land a day behind
  const url = "https://wikimedia.org/api/rest_v1/metrics/pageviews/top/en.wikipedia/all-access/" +
    d.getUTCFullYear() + "/" + String(d.getUTCMonth() + 1).padStart(2, "0") +
    "/" + String(d.getUTCDate()).padStart(2, "0");
  const j = await getJSON(url);
  const skip = /^(Main_Page|Special:|Wikipedia:|Portal:|Help:|File:|Talk:|User:|Template:)/;
  const rows = (j.items[0].articles || []).filter((x) => !skip.test(x.article)).slice(0, 10);
  const max = rows[0] ? rows[0].views : 1;

  clear(body);
  const ol = el("ol", "attn");
  rows.forEach((x, i) => {
    const li = document.createElement("li");
    const a = el("a");
    a.href = "https://en.wikipedia.org/wiki/" + encodeURIComponent(x.article);
    a.target = "_blank"; a.rel = "noopener noreferrer";
    a.appendChild(el("span", "attn-rank", String(i + 1).padStart(2, "0")));
    a.appendChild(el("span", "attn-title", x.article.replace(/_/g, " ")));
    const reads = el("span", "attn-reads", compact.format(x.views));
    reads.appendChild(el("small", null, " reads"));
    a.appendChild(reads);
    const bar = el("span", "attn-bar");
    const fill = el("i");
    fill.style.width = Math.max(4, Math.round((x.views / max) * 100)) + "%";
    bar.appendChild(fill);
    a.appendChild(bar);
    li.appendChild(a);
    ol.appendChild(li);
    STORIES++;
  });
  body.appendChild(ol);
  if (rows[0]) brief("attention", rows[0].article.replace(/_/g, " ") +
    " — " + compact.format(rows[0].views) + " reads in a day");
}

/* ---------- 04 · Technology (Hacker News) ---------- */

async function fillTech() {
  const body = document.getElementById("body-tech");
  const j = await getJSON(SRC.hn);
  const hits = (j.hits || []).sort((a, b) => b.points - a.points).slice(0, 8);
  clear(body);
  const grid = el("div", "stories");
  hits.forEach((h) => {
    const link = h.url || "https://news.ycombinator.com/item?id=" + h.objectID;
    grid.appendChild(storyRow({
      title: plain(h.title, 140),
      href: link,
      meta: (hostOf(link) ? hostOf(link) + " · " : "") +
        compact.format(h.num_comments || 0) + " comments · " + timeAgo(h.created_at_i * 1000),
      score: compact.format(h.points || 0),
      scoreLabel: "points",
    }));
  });
  body.appendChild(grid);
  if (hits[0]) brief("tech", plain(hits[0].title, 90));
}

/* ---------- 05 · Communities (Mastodon trending links) ---------- */

async function fillCommunities() {
  const body = document.getElementById("body-communities");
  const links = (await getJSON(SRC.social)).filter((l) => l && l.title).slice(0, 8);
  if (!links.length) throw new Error("square empty");
  clear(body);
  const grid = el("div", "stories");
  links.forEach((l) => {
    // history[0] = today's share counts across the fediverse
    const sharers = l.history && l.history[0] ? Number(l.history[0].accounts) : 0;
    grid.appendChild(storyRow({
      title: plain(l.title, 150),
      href: l.url,
      metaStrong: plain(l.provider_name, 40) || hostOf(l.url),
      meta: plain(l.description, 90) || "shared across the open social web",
      score: compact.format(sharers),
      scoreLabel: "sharing",
    }));
  });
  body.appendChild(grid);
  brief("communities", plain(links[0].title, 90));
}

/* ---------- 07 · Gaming (Lemmy c/games) ---------- */

async function fillGaming() {
  const body = document.getElementById("body-gaming");
  const j = await getJSON(SRC.games);
  const posts = (j.posts || []).filter((p) => !p.post.nsfw).slice(0, 6);
  if (!posts.length) throw new Error("no games today");
  clear(body);
  const grid = el("div", "stories");
  posts.forEach((p) => {
    const outside = hostOf(p.post.url || "");
    grid.appendChild(storyRow({
      title: plain(p.post.name, 150),
      href: p.post.ap_id || p.post.url,
      meta: (outside ? outside + " · " : "") +
        compact.format(p.counts.comments) + " comments · " + timeAgo(Date.parse(p.post.published)),
      score: "▲ " + compact.format(p.counts.score),
      scoreLabel: "score",
    }));
  });
  body.appendChild(grid);
  brief("gaming", plain(posts[0].post.name, 90));
}

/* ---------- 11 · Sports (BBC Sport wire) ---------- */

async function fillSports() {
  const body = document.getElementById("body-sports");
  const items = (await getFeed(SRC.sports)).slice(0, 6);
  clear(body);
  const grid = el("div", "stories");
  items.forEach((it, i) => {
    grid.appendChild(storyRow({
      title: plain(it.title, 140),
      href: it.link,
      big: i < 2,
      metaStrong: "BBC Sport",
      meta: (it.pubDate ? timeAgo(Date.parse(it.pubDate)) : ""),
      thumb: i < 2 ? httpsUrl(it.thumbnail) : null,
    }));
  });
  body.appendChild(grid);
  if (items[0]) brief("sports", plain(items[0].title, 90));
}

/* ---------- 06 · Markets ---------- */

function tile(label, value, changePct) {
  const box = el("div", "tile");
  box.appendChild(el("p", "tile-label", label));
  box.appendChild(el("p", "tile-value", value));
  const ch = el("p", "tile-change");
  if (changePct === null || changePct === undefined || Number.isNaN(changePct)) {
    ch.classList.add("flat");
    ch.appendChild(document.createTextNode("—"));
  } else {
    const dirUp = changePct >= 0;
    ch.classList.add(dirUp ? "up" : "down");
    ch.appendChild(icon(dirUp ? "up" : "down"));
    ch.appendChild(document.createTextNode(
      (dirUp ? "+" : "") + changePct.toFixed(changePct >= 10 || changePct <= -10 ? 1 : 2) + "%"));
  }
  box.appendChild(ch);
  return box;
}

async function fillMarkets() {
  const body = document.getElementById("body-markets");
  const start = new Date(Date.now() - 5 * 86400000).toISOString().slice(0, 10);
  const end = new Date().toISOString().slice(0, 10);
  const fxUrl = `https://api.frankfurter.app/${start}..${end}?from=USD&to=EUR,GBP,JPY`;

  const [coins, fx] = await Promise.allSettled([getJSON(SRC.coins), getJSON(fxUrl)]);
  if (coins.status === "rejected" && fx.status === "rejected") throw coins.reason;

  clear(body);
  const grid = el("div", "tiles");

  if (coins.status === "fulfilled") {
    const c = coins.value;
    for (const [id, label] of [["bitcoin", "Bitcoin"], ["ethereum", "Ethereum"], ["solana", "Solana"]]) {
      if (!c[id]) continue;
      grid.appendChild(tile(label, "$" + money.format(c[id].usd), c[id].usd_24h_change));
    }
  }

  if (fx.status === "fulfilled") {
    const days = Object.keys(fx.value.rates).sort();
    const first = fx.value.rates[days[0]], last = fx.value.rates[days[days.length - 1]];
    for (const [code, label] of [["EUR", "USD → EUR"], ["GBP", "USD → GBP"], ["JPY", "USD → JPY"]]) {
      if (!(code in last)) continue;
      const pct = first[code] ? ((last[code] - first[code]) / first[code]) * 100 : null;
      grid.appendChild(tile(label, code === "JPY" ? last[code].toFixed(1) : last[code].toFixed(3), pct));
    }
  }

  body.appendChild(grid);
  STORIES += grid.children.length;
}

/* ---------- 08 · Anime (season now) ---------- */

async function fillAnime() {
  const body = document.getElementById("body-anime");
  const j = await getJSON(SRC.anime);
  const shows = (j.data || [])
    .filter((a) => a.members)
    .sort((a, b) => b.members - a.members)
    .slice(0, 8);
  clear(body);
  const grid = el("div", "cards");
  shows.forEach((s) => {
    const a = el("a", "card");
    a.href = s.url; a.target = "_blank"; a.rel = "noopener noreferrer";
    const src = httpsUrl(s.images && s.images.webp && s.images.webp.large_image_url) ||
                httpsUrl(s.images && s.images.jpg && s.images.jpg.image_url);
    if (src) {
      const img = el("img");
      img.src = src; img.alt = ""; img.loading = "lazy";
      a.appendChild(img);
    }
    a.appendChild(el("p", "card-title", plain(s.title_english || s.title, 70)));
    const meta = el("p", "card-meta");
    if (s.score) { meta.appendChild(el("b", null, "★ " + s.score.toFixed(2))); meta.appendChild(document.createTextNode(" · ")); }
    meta.appendChild(document.createTextNode(compact.format(s.members) + " watching"));
    a.appendChild(meta);
    grid.appendChild(a);
    STORIES++;
  });
  body.appendChild(grid);
  if (shows[0]) brief("anime", plain(shows[0].title_english || shows[0].title, 60) +
    " leads the season — " + compact.format(shows[0].members) + " watching");
}

/* ---------- 09 · Screens (on air tonight) ---------- */

async function fillScreens() {
  const body = document.getElementById("body-screens");
  const today = new Date().toISOString().slice(0, 10);
  const j = await getJSON("https://api.tvmaze.com/schedule?country=US&date=" + today);
  const seen = new Set();
  const eps = (j || [])
    .filter((e) => e.show && e.show.weight >= 80 && e.airtime)
    .sort((a, b) => b.show.weight - a.show.weight || a.airtime.localeCompare(b.airtime))
    .filter((e) => !seen.has(e.show.id) && seen.add(e.show.id))
    .slice(0, 8);
  if (!eps.length) throw new Error("empty slate");

  clear(body);
  const ol = el("ol", "slate");
  eps.forEach((e) => {
    const li = document.createElement("li");
    const a = el("a");
    a.href = e.show.url; a.target = "_blank"; a.rel = "noopener noreferrer";
    const [hh, mm] = e.airtime.split(":").map(Number);
    const h12 = ((hh + 11) % 12) + 1;
    a.appendChild(el("span", "slate-time", h12 + ":" + String(mm).padStart(2, "0") + (hh >= 12 ? " PM" : " AM")));
    a.appendChild(el("span", "slate-show", plain(e.show.name, 60)));
    const net = (e.show.network && e.show.network.name) || (e.show.webChannel && e.show.webChannel.name) || "TV";
    a.appendChild(el("span", "slate-ep",
      net + " · S" + (e.season || "?") + "E" + (e.number || "?") +
      (e.name ? " — " + plain(e.name, 50) : "")));
    li.appendChild(a);
    ol.appendChild(li);
    STORIES++;
  });
  body.appendChild(ol);
  brief("screens", plain(eps[0].show.name, 60) + " airs tonight on " +
    ((eps[0].show.network && eps[0].show.network.name) || "TV"));
}

/* ---------- 10 · Music (most played, US) ---------- */

async function fillMusic() {
  const body = document.getElementById("body-music");
  const j = await getJSON(SRC.music);
  const songs = ((j.feed && j.feed.results) || []).slice(0, 10);
  if (!songs.length) throw new Error("chart empty");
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
    t.appendChild(el("span", "chart-song", plain(s.name, 60)));
    t.appendChild(document.createElement("br"));
    t.appendChild(el("span", "chart-artist", plain(s.artistName, 60)));
    a.appendChild(t);
    li.appendChild(a);
    ol.appendChild(li);
    STORIES++;
  });
  body.appendChild(ol);
  brief("music", "“" + plain(songs[0].name, 50) + "” — " +
    plain(songs[0].artistName, 40) + " holds No. 1");
}

/* ---------- 12 · The Sky ---------- */

const CITIES = [
  { name: "Tokyo", lat: 35.68, lon: 139.77 },
  { name: "Delhi", lat: 28.61, lon: 77.21 },
  { name: "Cairo", lat: 30.04, lon: 31.24 },
  { name: "London", lat: 51.51, lon: -0.13 },
  { name: "Paris", lat: 48.86, lon: 2.35 },
  { name: "New York", lat: 40.71, lon: -74.01 },
  { name: "Los Angeles", lat: 34.05, lon: -118.24 },
  { name: "São Paulo", lat: -23.55, lon: -46.63 },
  { name: "Sydney", lat: -33.87, lon: 151.21 },
];

function skyOf(code) {
  if (code === 0) return ["sun", "Clear"];
  if (code <= 2) return ["partly", "Partly cloudy"];
  if (code === 3) return ["cloud", "Overcast"];
  if (code <= 48) return ["fog", "Fog"];
  if (code <= 57) return ["rain", "Drizzle"];
  if (code <= 67) return ["rain", "Rain"];
  if (code <= 77) return ["snow", "Snow"];
  if (code <= 82) return ["rain", "Showers"];
  if (code <= 86) return ["snow", "Snow showers"];
  return ["storm", "Thunderstorm"];
}

async function fillSky() {
  const body = document.getElementById("body-sky");
  const url = "https://api.open-meteo.com/v1/forecast?latitude=" + CITIES.map((c) => c.lat).join(",") +
    "&longitude=" + CITIES.map((c) => c.lon).join(",") +
    "&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1";
  const j = await getJSON(url);
  const list = Array.isArray(j) ? j : [j];
  clear(body);
  const grid = el("div", "sky");
  CITIES.forEach((c, i) => {
    const d = list[i] && list[i].daily;
    if (!d) return;
    const [ic, label] = skyOf(d.weather_code[0]);
    const cell = el("div", "sky-cell");
    cell.appendChild(el("p", "sky-city", c.name));
    cell.appendChild(icon(ic));
    cell.appendChild(el("p", "sky-cond", label));
    const t = el("p", "sky-temp");
    t.appendChild(el("span", "hi", Math.round(d.temperature_2m_max[0]) + "°"));
    t.appendChild(document.createTextNode(" / "));
    t.appendChild(el("span", "lo", Math.round(d.temperature_2m_min[0]) + "°"));
    cell.appendChild(t);
    grid.appendChild(cell);
  });
  body.appendChild(grid);
}

/* ---------- The Wire (ticker) ---------- */

async function fillTicker() {
  const track = document.getElementById("ticker-track");
  const items = (await getFeed(SRC.trends)).slice(0, 14);
  if (!items.length) throw new Error("wire quiet");
  clear(track);
  const words = items.map((it) => plain(it.title, 40));
  [...words, ...words].forEach((w, i) => {   // doubled for a seamless loop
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

/* ==========================================================================
   Chrome — scroll spy + reading progress
   ========================================================================== */

function initSpy() {
  const chips = new Map(
    [...document.querySelectorAll(".chip")].map((c) => [c.getAttribute("href").slice(1), c]));
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      chips.forEach((c) => c.classList.remove("is-active"));
      const chip = chips.get(e.target.id);
      if (chip) {
        chip.classList.add("is-active");
        chip.scrollIntoView({ block: "nearest", inline: "nearest" });
      }
    }
  }, { rootMargin: "-35% 0px -60% 0px" });
  document.querySelectorAll("main section[id]").forEach((s) => io.observe(s));
}

function initProgress() {
  const bar = document.getElementById("progress-bar");
  let ticking = false;
  const paint = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.width = (max > 0 ? (window.scrollY / max) * 100 : 0) + "%";
    ticking = false;
  };
  window.addEventListener("scroll", () => {
    if (!ticking) { ticking = true; requestAnimationFrame(paint); }
  }, { passive: true });
}

/* ==========================================================================
   Press run
   ========================================================================== */

async function publish() {
  const desks = [
    ["Front-page", "front-lead", fillFront],
    ["World", "body-world", fillWorld],
    ["Attention", "body-attention", fillAttention],
    ["Technology", "body-tech", fillTech],
    ["Communities", "body-communities", fillCommunities],
    ["Markets", "body-markets", fillMarkets],
    ["Gaming", "body-gaming", fillGaming],
    ["Anime", "body-anime", fillAnime],
    ["Screens", "body-screens", fillScreens],
    ["Music", "body-music", fillMusic],
    ["Sports", "body-sports", fillSports],
    ["Sky", "body-sky", fillSky],
    ["Wire", "ticker-track", fillTicker],
  ];

  const results = await Promise.allSettled(desks.map(([, , fn]) => fn()));

  const missed = [];
  results.forEach((r, i) => {
    if (r.status === "rejected") {
      missed.push(desks[i][0]);
      const bodyEl = document.getElementById(desks[i][1]);
      if (desks[i][0] === "Wire") {
        clear(bodyEl);
        bodyEl.appendChild(el("span", "ticker-item", "The wire is quiet today."));
      } else if (bodyEl) {
        deadDesk(bodyEl, desks[i][0]);
      }
      console.warn("Desk missed deadline:", desks[i][0], r.reason);
    }
  });

  renderBrief();

  const hh = String(NOW.getHours()).padStart(2, "0");
  const mm = String(NOW.getMinutes()).padStart(2, "0");
  document.getElementById("colophon-status").textContent =
    `Edition No. ${money.format(EDITION_NO)} · composed at ${hh}:${mm} · ` +
    `${STORIES} stories from 13 live sources` +
    (missed.length ? ` · ${missed.length} desk${missed.length > 1 ? "s" : ""} missed deadline` : " · all desks reported");
}

function init() {
  stampMasthead();
  initTheme();
  initSpy();
  initProgress();
  publish();
}

document.addEventListener("DOMContentLoaded", init);
