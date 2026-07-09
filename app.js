
"use strict";

/* ==========================================================================
   （エンドポイント）
   ========================================================================== */

// EN: All external data source URLs used by this app, grouped in one place.

const nhk = (cat) => "https://www3.nhk.or.jp/rss/news/" + cat + ".xml";

const SRC = {
  domestic: nhk("cat0"),                                  // NHK 主要
  world:    nhk("cat6"),                                  // NHK 国際
  sports:   nhk("cat7"),                                  // NHK スポーツ
  net:      "https://b.hatena.ne.jp/hotentry.rss",        // はてブ総合
  gaming:   "https://www.4gamer.net/rss/index.xml",
  trends:   "https://trends.google.co.jp/trending/rss?geo=JP",
  hn:       "https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=12",
  coins:    "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana&vs_currencies=jpy&include_24hr_change=true",
  anime:    "https://api.jikan.moe/v4/seasons/now?sfw=true&limit=10",
  movies:   "https://itunes.apple.com/jp/rss/topmovies/limit=10/json",
  music:    "https://rss.applemarketingtools.com/api/v2/jp/music/most-played/10/songs.json",
};

// EN: CORS proxy fallbacks — used when a source doesn't allow direct
// cross-origin fetch from the browser.
const PROXIES = [
  (u) => "https://api.allorigins.win/raw?url=" + encodeURIComponent(u),
  (u) => "https://corsproxy.io/?url=" + encodeURIComponent(u),
];

const FETCH_TIMEOUT_MS = 14000;
const CACHE_TTL_MS = 10 * 60 * 1000;


// EN: Safe DOM helpers section — small utilities so the rest of the code
// never has to touch innerHTML with untrusted content.

// EN: Create an element, optionally set class + text (via textContent, safe).
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

// EN: Remove all children of a node.
function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }

// EN: Strip HTML tags/entities from a raw string and truncate to maxLen.
// Used to sanitize feed titles/descriptions before displaying as text.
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

// EN: Extract hostname (without www.) from a URL, for source labels.
function hostOf(url) {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return ""; }
}

// EN: Validate a URL and force it to be https-only (reject non-https links).
function httpsUrl(raw) {
  try {
    const u = new URL(String(raw).replace(/&amp;/g, "&"));
    return u.protocol === "https:" ? u.href : null;
  } catch { return null; }
}

const compact = new Intl.NumberFormat("ja", { notation: "compact", maximumFractionDigits: 1 });
const money = new Intl.NumberFormat("ja-JP", { maximumFractionDigits: 0 });

// EN: Format a timestamp (ms) as relative "X minutes/hours/days ago" in Japanese.
function timeAgo(ms) {
  const s = Math.max(0, (Date.now() - ms) / 1000);
  if (s < 3600) return Math.max(1, Math.round(s / 60)) + "分前";
  if (s < 86400) return Math.round(s / 3600) + "時間前";
  return Math.round(s / 86400) + "日前";
}

// EN: Icon system — builds small SVGs from hardcoded path data only
// (never from remote input), keeps things safe and dependency-free.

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

// EN: Build an <svg> element for the named icon (weather icons + up/down arrows).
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


// EN: Networking layer — timeout handling, proxy fallback, and localStorage
// caching so the page still shows something if a source is down.

// EN: Read a cached JSON value by key; flags whether it's still "fresh" (< TTL).
function cacheGet(key) {
  try {
    const hit = JSON.parse(localStorage.getItem("signal:" + key));
    if (hit && Date.now() - hit.t < CACHE_TTL_MS) return { fresh: true, j: hit.j };
    if (hit) return { fresh: false, j: hit.j };
  } catch { /* 紙庫なし */ }
  return null;
}

// EN: Write a value to localStorage cache with current timestamp.
function cacheSet(key, j) {
  try { localStorage.setItem("signal:" + key, JSON.stringify({ t: Date.now(), j })); }
  catch { /* 満杯でも刷り続ける */ }
}

// EN: fetch() wrapped with an abort timeout so a slow source can't hang the page.
async function fetchText(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error("HTTP " + res.status);
    return await res.text();
  } finally { clearTimeout(timer); }
}

// EN: Try direct fetch (if allowed) then each CORS proxy in order until one works.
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

// EN: Fetch + parse JSON, using cache-first (fresh) and falling back to stale
// cache on network failure so a desk never goes fully blank if avoidable.
async function getJSON(url, { direct = true } = {}) {
  const hit = cacheGet(url);
  if (hit && hit.fresh) return hit.j;
  try {
    const j = JSON.parse(await textViaAnyRoute(url, direct));
    cacheSet(url, j);
    return j;
  } catch (err) {
    if (hit) return hit.j;            
    throw err;
  }
}

/* ---------- RSS / Atom / RDF → 共通の形 ---------- */

// EN: Feed parsing section — normalizes RSS/Atom/RDF into a common
// { title, link, description, pubDate, thumbnail, bookmarks } shape.

// EN: Get text content of first matching tag name from a list of candidates.
function childText(item, names) {
  for (const name of names) {
    const els = item.getElementsByTagName(name);
    if (els.length && els[0].textContent.trim()) return els[0].textContent.trim();
  }
  return "";
}

// EN: Parse raw XML feed text into an array of normalized item objects.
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
    const media = it.getElementsByTagName("media:thumbnail")[0] || it.getElementsByTagName("media:content")[0]
      || it.getElementsByTagName("hatena:imageurl")[0];
    if (media) thumbnail = media.getAttribute("url") || media.textContent.trim();
    return {
      title: childText(it, ["title"]),
      link,
      description: childText(it, ["description", "summary"]),
      pubDate: childText(it, ["pubDate", "dc:date", "published", "updated"]),
      thumbnail,
      bookmarks: Number(childText(it, ["hatena:bookmarkcount"])) || 0,
    };
  }).filter((it) => it.title);
}

// EN: Fetch + parse an RSS feed, with cache-first/stale-fallback like getJSON.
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

/* ---------- （NHKのRSSには画像が無い） ---------- */

// EN: NHK's RSS has no images, so fetch the article page and scrape its
// og:image meta tag instead. Cached forever (article photos don't change).
async function ogImage(pageUrl) {
  const key = "og:" + pageUrl;
  const hit = cacheGet(key);
  if (hit) return hit.j;                 
  let src = null;
  try {
    const html = await textViaAnyRoute(pageUrl, false);
    const m = html.match(/property=["']og:image["'][^>]*content=["']([^"']+)["']/i) ||
              html.match(/content=["']([^"']+)["'][^>]*property=["']og:image["']/i);
    src = m ? httpsUrl(m[1]) : null;
  } catch { /* 写真なしでも刷る */ }
  cacheSet(key, src);
  return src;
}


// EN: Fetch og:image asynchronously and append it to an already-rendered
// story row once it arrives (non-blocking, progressive enhancement).
function lateThumb(row, pageUrl) {
  ogImage(pageUrl).then((src) => {
    if (!src || row.querySelector(".story-thumb")) return;
    const img = el("img", "story-thumb");
    img.src = src; img.alt = ""; img.loading = "lazy";
    img.width = 92; img.height = 68;
    img.addEventListener("error", () => img.remove());
    row.appendChild(img);
  });
}

/* ---------- 毎日更新される海外面のため） ---------- */

// EN: Auto-translate English text to Japanese via Google's public translate
// endpoint. Cached (translations don't go stale). Falls back to original
// text on failure — never blocks rendering.
async function jaTranslate(text) {
  const key = "tr:" + text.slice(0, 120);
  const hit = cacheGet(key);
  if (hit) return hit.j;              
  const url =
    "https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=ja&dt=t&q=" +
    encodeURIComponent(text.slice(0, 800));
  const j = JSON.parse(await fetchText(url));
  const out = (j[0] || []).map((seg) => seg && seg[0]).filter(Boolean).join("").trim();
  if (!out) throw new Error("empty translation");
  cacheSet(key, out);
  return out;
}

/* ==========================================================================
   版の基本情報
   ========================================================================== */

// EN: Compute today's "edition" metadata — date string, edition number
// (days since 2020-01-01), morning/evening edition, Reiwa year.

const NOW = new Date();
const EDITION_NO = Math.floor((NOW - new Date(2020, 0, 1)) / 86400000);
const IS_EVENING = NOW.getHours() >= 17 || NOW.getHours() < 5;
const EDITION_NAME = IS_EVENING ? "夕刊" : "朝刊";
const REIWA = NOW.getFullYear() - 2018;
const DATE_LINE = new Intl.DateTimeFormat("ja-JP", {
  year: "numeric", month: "long", day: "numeric", weekday: "short",
}).format(NOW) + "・令和" + REIWA + "年";

// EN: Write date/edition info into the masthead header elements.
function stampMasthead() {
  document.getElementById("m-date").textContent = DATE_LINE;
  document.getElementById("m-edition").textContent = EDITION_NAME;
  document.getElementById("m-no").textContent = "第" + money.format(EDITION_NO) + "号";
}



// EN: Day/night theme toggle logic.

// EN: Apply a theme (light/dark) to <html data-theme> and swap the toggle icon.
function applyTheme(mode) {
  document.documentElement.dataset.theme = mode;
  const btn = document.getElementById("theme-toggle");
  clear(btn);
  btn.appendChild(icon(mode === "dark" ? "sun" : "moon"));
}

// EN: Determine initial theme: saved preference > OS preference / time of day
// (dark after 17:00 or before 05:00). Wires up the toggle button click.
function initTheme() {
  let mode;
  try { mode = localStorage.getItem("signal:theme"); } catch { /* プライベートモード */ }
  if (mode !== "light" && mode !== "dark") {
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    mode = (prefersDark || IS_EVENING) ? "dark" : "light";
  }
  applyTheme(mode);
  document.getElementById("theme-toggle").addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(next);
    try { localStorage.setItem("signal:theme", next); } catch { /* 構わず進む */ }
  });
}

/* ==========================================================================
   共通の組版部品
   ========================================================================== */

// EN: Shared layout-building helpers reused across multiple desks.

let STORIES = 0;   // EN: running count of stories rendered, shown in footer status

// 記事一行：見出し＋メタ行。右側にサムネイルか「注目度」の数字を置く。
// すべて配信元への本物のリンク。
// Builds one clickable story row 
function storyRow(o) {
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

  STORIES++;
  return a;
}

// EN: Render a "section unavailable today" fallback message for a failed desk.
function deadDesk(bodyEl, name) {
  clear(bodyEl);
  bodyEl.appendChild(el("p", "desk-dead",
    `${name}は本日、通信障害のため休載します。あすの版で再開の見込みです。`));
}



// EN: "Today's highlights" sidebar on the front page

const BRIEF = new Map();
const BRIEF_ORDER = [
  ["domestic", "国内"], ["world", "国際"], ["attention", "注目度"],
  ["tech", "テック"], ["net", "ネット"], ["gaming", "ゲーム"],
  ["anime", "アニメ"], ["movies", "映画"], ["music", "音楽"], ["sports", "スポーツ"],
];

// EN: Register a one-line summary for a given desk id.
function brief(id, line) { BRIEF.set(id, line); }

// EN: Render the collected briefs into the front-page sidebar list, in fixed order.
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
  if (!any) list.appendChild(el("li", "brief-wait", "本日は電波が静かです。再読み込みでもう一度お試しください。"));
}

/* ==========================================================================
   各面の組版
   ========================================================================== */

// EN: One fill* function per section ("desk") — fetches its data source
// and renders the section body.
const domesticFeedP = getFeed(SRC.domestic);   // 一面と国内面で共有する
// EN: shared promise — front page and domestic desk both use NHK main feed,
// fetched only once.

/* ---------- 01 · 一面トップ ---------- */

// EN: Front page hero — uses the top domestic story as lead, with async
// og:image photo appended once fetched.
async function fillFront() {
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
  STORIES++;

  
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

/* ---------- 02 · 国内（NHK主要） ---------- */

// EN: Domestic desk — items 2-9 of the same NHK feed used by the front page
// (item 0 already used as lead there).
async function fillDomestic() {
  const body = document.getElementById("body-domestic");
  const items = (await domesticFeedP).slice(1, 9);
  clear(body);
  const grid = el("div", "stories");
  items.forEach((it, i) => {
    const row = storyRow({
      title: plain(it.title, 90),
      href: it.link,
      big: i < 2,
      metaStrong: "NHK",
      meta: (i < 2 && it.description ? plain(it.description, 60) + " · " : "") +
        (it.pubDate ? timeAgo(Date.parse(it.pubDate)) : ""),
    });
    grid.appendChild(row);
    if (i < 2) lateThumb(row, it.link);
  });
  body.appendChild(grid);
  if (items[0]) brief("domestic", plain(items[0].title, 60));
}

/* ---------- 03 · 国際（NHK国際） ---------- */

// EN: World desk — NHK international feed, top 8 items.
async function fillWorld() {
  const body = document.getElementById("body-world");
  const items = (await getFeed(SRC.world)).slice(0, 8);
  clear(body);
  const grid = el("div", "stories");
  items.forEach((it, i) => {
    const row = storyRow({
      title: plain(it.title, 90),
      href: it.link,
      big: i < 2,
      metaStrong: "NHK国際",
      meta: (i < 2 && it.description ? plain(it.description, 60) + " · " : "") +
        (it.pubDate ? timeAgo(Date.parse(it.pubDate)) : ""),
    });
    grid.appendChild(row);
    if (i < 2) lateThumb(row, it.link);
  });
  body.appendChild(grid);
  if (items[0]) brief("world", plain(items[0].title, 60));
}

/* ---------- ---------- */

// EN: "Attention index" desk — top Japanese Wikipedia articles by pageviews
// for yesterday (data lags one day). Filters out meta/system pages, shows
// a ranked list with a relative bar chart.
async function fillAttention() {
  const body = document.getElementById("body-attention");
  const d = new Date(Date.now() - 86400000); // 閲覧数の集計は一日遅れで届く
  const url = "https://wikimedia.org/api/rest_v1/metrics/pageviews/top/ja.wikipedia/all-access/" +
    d.getUTCFullYear() + "/" + String(d.getUTCMonth() + 1).padStart(2, "0") +
    "/" + String(d.getUTCDate()).padStart(2, "0");
  const j = await getJSON(url);
  const skip = /^(メインページ|特別:|Wikipedia:|Portal:|ヘルプ:|ファイル:|ノート:|テンプレート:|利用者:|プロジェクト:|カテゴリ:)/;
  const rows = (j.items[0].articles || []).filter((x) => !skip.test(x.article)).slice(0, 10);
  const max = rows[0] ? rows[0].views : 1;

  clear(body);
  const ol = el("ol", "attn");
  rows.forEach((x, i) => {
    const li = document.createElement("li");
    const a = el("a");
    a.href = "https://ja.wikipedia.org/wiki/" + encodeURIComponent(x.article);
    a.target = "_blank"; a.rel = "noopener noreferrer";
    a.appendChild(el("span", "attn-rank", String(i + 1).padStart(2, "0")));
    a.appendChild(el("span", "attn-title", x.article.replace(/_/g, " ")));
    const reads = el("span", "attn-reads", compact.format(x.views));
    reads.appendChild(el("small", null, " 閲覧"));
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
  if (rows[0]) brief("attention", "「" + rows[0].article.replace(/_/g, " ") +
    "」に一日で" + compact.format(rows[0].views) + "閲覧");
}

/* ---------- 05 · テクノロジー ---------- */

// EN: Tech desk — top Hacker News front-page stories, sorted by points.
// Titles are auto-translated to Japanese in one batch; original English
// title kept as a tooltip; falls back to English on translation failure.
async function fillTech() {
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

/* ---------- 06 · ネットの話題 ---------- */

// EN: Net-buzz desk — Hatena Bookmark's "hot entries" feed, top 8.
async function fillNet() {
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

/* ---------- 07 · 市場 ---------- */

// EN: Reusable market tile: label + value + up/down % change indicator.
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

// EN: Markets desk — crypto prices in JPY (CoinGecko) + JPY exchange rates
// (Frankfurter API, USD/EUR/GBP crossed to JPY). Both sources fetched in
// parallel; renders whichever succeeds even if the other fails.
async function fillMarkets() {
  const body = document.getElementById("body-markets");
  const start = new Date(Date.now() - 5 * 86400000).toISOString().slice(0, 10);
  const end = new Date().toISOString().slice(0, 10);
  const fxUrl = `https://api.frankfurter.app/${start}..${end}?from=USD&to=JPY,EUR,GBP`;

  const [coins, fx] = await Promise.allSettled([getJSON(SRC.coins), getJSON(fxUrl)]);
  if (coins.status === "rejected" && fx.status === "rejected") throw coins.reason;

  clear(body);
  const grid = el("div", "tiles");

  if (coins.status === "fulfilled") {
    const c = coins.value;
    for (const [id, label] of [["bitcoin", "ビットコイン"], ["ethereum", "イーサリアム"], ["solana", "ソラナ"]]) {
      if (!c[id]) continue;
      grid.appendChild(tile(label, "¥" + money.format(c[id].jpy), c[id].jpy_24h_change));
    }
  }

  if (fx.status === "fulfilled") {
    const days = Object.keys(fx.value.rates).sort();
    const first = fx.value.rates[days[0]], last = fx.value.rates[days[days.length - 1]];
    
    // EN: USD/JPY used directly; EUR/JPY and GBP/JPY are synthesized by
    // cross-multiplying through USD since the API returns USD-based rates.
    const cross = (r, code) => (r.JPY && r[code]) ? r.JPY / r[code] : null;
    const pairs = [
      ["ドル円", last.JPY, first.JPY],
      ["ユーロ円", cross(last, "EUR"), cross(first, "EUR")],
      ["ポンド円", cross(last, "GBP"), cross(first, "GBP")],
    ];
    for (const [label, now, before] of pairs) {
      if (!now) continue;
      const pct = before ? ((now - before) / before) * 100 : null;
      grid.appendChild(tile(label, now.toFixed(2) + "円", pct));
    }
  }

  body.appendChild(grid);
  STORIES += grid.children.length;
}

/* ---------- 08 · ゲーム（4Gamer） ---------- */

// EN: Gaming desk — 4Gamer RSS feed, top 8 items.
async function fillGaming() {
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

/* ---------- 09 · アニメ（今期） ---------- */

// EN: Anime desk — current-season anime from Jikan (MyAnimeList API),
// ranked by member/viewer count, shown as image cards.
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
    a.appendChild(el("p", "card-title", plain(s.title_japanese || s.title, 50)));
    const meta = el("p", "card-meta");
    if (s.score) { meta.appendChild(el("b", null, "★ " + s.score.toFixed(2))); meta.appendChild(document.createTextNode(" · ")); }
    meta.appendChild(document.createTextNode(compact.format(s.members) + "人視聴"));
    a.appendChild(meta);
    grid.appendChild(a);
    STORIES++;
  });
  body.appendChild(grid);
  if (shows[0]) brief("anime", "「" + plain(shows[0].title_japanese || shows[0].title, 40) +
    "」が今期首位 — " + compact.format(shows[0].members) + "人が視聴中");
}

/* ---------- 10 · 映画（iTunes Japan チャート） ---------- */

// EN: Movies desk — iTunes Japan top movies chart (RSS-as-JSON feed),
// rendered as a ranked list with cover art.
async function fillMovies() {
  const body = document.getElementById("body-movies");
  const j = await getJSON(SRC.movies);
  let entries = (j.feed && j.feed.entry) || [];
  if (!Array.isArray(entries)) entries = [entries];
  entries = entries.slice(0, 10);
  if (!entries.length) throw new Error("チャートが空");

  clear(body);
  const ol = el("ol", "chart");
  entries.forEach((e, i) => {
    const li = document.createElement("li");
    const a = el("a");
    a.href = (e.id && e.id.label) || "#";
    a.target = "_blank"; a.rel = "noopener noreferrer";
    a.appendChild(el("span", "chart-rank", i + 1));
    const imgs = e["im:image"] || [];
    const art = httpsUrl(imgs.length ? imgs[imgs.length - 1].label : null);
    if (art) {
      const img = el("img");
      img.src = art; img.alt = ""; img.loading = "lazy";
      img.width = 56; img.height = 56;
      a.appendChild(img);
    } else {
      a.appendChild(el("span"));
    }
    const t = el("span");
    t.appendChild(el("span", "chart-song", plain(e["im:name"] && e["im:name"].label, 50)));
    t.appendChild(document.createElement("br"));
    const sub = (e["im:releaseDate"] && e["im:releaseDate"].attributes && e["im:releaseDate"].attributes.label) ||
      (e.category && e.category.attributes && e.category.attributes.label) || "";
    t.appendChild(el("span", "chart-artist", plain(sub, 40)));
    a.appendChild(t);
    li.appendChild(a);
    ol.appendChild(li);
    STORIES++;
  });
  body.appendChild(ol);
  brief("movies", "「" + plain(entries[0]["im:name"] && entries[0]["im:name"].label, 40) + "」がチャート首位");
}

/* ---------- 11 · 音楽（Apple Music 日本） ---------- */

// EN: Music desk — Apple Music Japan "most played" songs chart.
async function fillMusic() {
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
    STORIES++;
  });
  body.appendChild(ol);
  brief("music", "「" + plain(songs[0].name, 40) + "」（" +
    plain(songs[0].artistName, 30) + "）が首位");
}

/* ---------- 12 · スポーツ（NHK） ---------- */

// EN: Sports desk — NHK sports RSS feed, top 6 items.
async function fillSports() {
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

/* ---------- 13 · 空もよう ---------- */

// EN: Weather desk section — fixed list of 9 major Japanese cities with
// coordinates, used for a single batched Open-Meteo request.
const CITIES = [
  { name: "札幌", lat: 43.06, lon: 141.35 },
  { name: "仙台", lat: 38.27, lon: 140.87 },
  { name: "東京", lat: 35.68, lon: 139.77 },
  { name: "金沢", lat: 36.56, lon: 136.66 },
  { name: "名古屋", lat: 35.18, lon: 136.91 },
  { name: "大阪", lat: 34.69, lon: 135.5 },
  { name: "広島", lat: 34.39, lon: 132.46 },
  { name: "福岡", lat: 33.59, lon: 130.4 },
  { name: "那覇", lat: 26.21, lon: 127.68 },
];

// EN: Map Open-Meteo's numeric weather_code to an icon name + Japanese label.
function skyOf(code) {
  if (code === 0) return ["sun", "快晴"];
  if (code <= 2) return ["partly", "晴れ時々曇り"];
  if (code === 3) return ["cloud", "曇り"];
  if (code <= 48) return ["fog", "霧"];
  if (code <= 57) return ["rain", "霧雨"];
  if (code <= 67) return ["rain", "雨"];
  if (code <= 77) return ["snow", "雪"];
  if (code <= 82) return ["rain", "にわか雨"];
  if (code <= 86) return ["snow", "にわか雪"];
  return ["storm", "雷雨"];
}

// EN: Weather desk — one batched request for all 9 cities' today forecast
// (max/min temp + weather code), rendered as a grid of city tiles.
async function fillSky() {
  const body = document.getElementById("body-sky");
  const url = "https://api.open-meteo.com/v1/forecast?latitude=" + CITIES.map((c) => c.lat).join(",") +
    "&longitude=" + CITIES.map((c) => c.lon).join(",") +
    "&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=Asia%2FTokyo&forecast_days=1";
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

/* ---------- 電光板（検索急上昇） ---------- */

// EN: Trending-searches ticker — Google Trends RSS 
async function fillTicker() {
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

/* ==========================================================================
   紙面まわりの動き — 面ナビの追従と読了バー
   ========================================================================== */

// EN: Page-chrome behavior — nav bar section  and
// the reading-progress bar.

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

// EN: Reading-progress bar —  ( via rAF).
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
   発行
   ========================================================================== */

// EN: Main entry point — .
async function publish() {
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
    `13の生信号から${STORIES}本を掲載` +
    (missed.length ? ` · ${missed.join("・")}が休載` : " · 全面、通信良好");
}

// EN: App bootstrap — sets masthead, theme, nav behavior, then publishes.
function init() {
  stampMasthead();
  initTheme();
  initSpy();
  initProgress();
  publish();
}

document.addEventListener("DOMContentLoaded", init);