/* built from src/js (npm run build:js) */
"use strict";
(() => {
  // src/js/dom.js
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== void 0 && text !== null) node.textContent = String(text);
    return node;
  }
  function clear(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }
  function plain(raw, maxLen = 400) {
    const text = String(raw ?? "").replace(/<[^>]*>/g, " ").replace(/&nbsp;|&#160;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();
    return text.length > maxLen ? text.slice(0, maxLen - 1) + "\u2026" : text;
  }
  function hostOf(url) {
    try {
      return new URL(url).hostname.replace(/^www\./, "");
    } catch {
      return "";
    }
  }
  function httpsUrl(raw) {
    try {
      const u = new URL(String(raw).replace(/&amp;/g, "&"));
      return u.protocol === "https:" ? u.href : null;
    } catch {
      return null;
    }
  }
  var compact = new Intl.NumberFormat("ja", { notation: "compact", maximumFractionDigits: 1 });
  var money = new Intl.NumberFormat("ja-JP", { maximumFractionDigits: 0 });
  function timeAgo(ms) {
    const s = Math.max(0, (Date.now() - ms) / 1e3);
    if (s < 3600) return Math.max(1, Math.round(s / 60)) + "\u5206\u524D";
    if (s < 86400) return Math.round(s / 3600) + "\u6642\u9593\u524D";
    return Math.round(s / 86400) + "\u65E5\u524D";
  }

  // src/js/edition.js
  var NOW = /* @__PURE__ */ new Date();
  var EDITION_NO = Math.floor((NOW - new Date(2020, 0, 1)) / 864e5);
  var IS_EVENING = NOW.getHours() >= 17 || NOW.getHours() < 5;
  var EDITION_NAME = IS_EVENING ? "\u5915\u520A" : "\u671D\u520A";
  var REIWA = NOW.getFullYear() - 2018;
  var DATE_LINE = new Intl.DateTimeFormat("ja-JP", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "short"
  }).format(NOW) + "\u30FB\u4EE4\u548C" + REIWA + "\u5E74";
  function stampMasthead() {
    document.getElementById("m-date").textContent = DATE_LINE;
    document.getElementById("m-edition").textContent = EDITION_NAME;
    document.getElementById("m-no").textContent = "\u7B2C" + money.format(EDITION_NO) + "\u53F7";
  }

  // src/js/icons.js
  var SVGNS = "http://www.w3.org/2000/svg";
  var ICON = {
    sun: ["M12 8a4 4 0 100 8 4 4 0 000-8z", "M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5 5l1.6 1.6M17.4 17.4L19 19M19 5l-1.6 1.6M6.6 17.4L5 19"],
    moon: ["M20 14.5A8.5 8.5 0 019.5 4a7 7 0 1010.5 10.5z"],
    cloud: ["M6.5 19a4.5 4.5 0 01-.6-8.96A6 6 0 0117.6 12.1 3.8 3.8 0 0116.8 19z"],
    partly: ["M17 2.6v1.8", "M21.4 7h-1.8", "M19.9 4.1l-1.3 1.3", "M14.5 5.6a3.4 3.4 0 013.3 3.3", "M6.5 20a4.5 4.5 0 01-.6-8.96A6 6 0 0117.6 13.1 3.8 3.8 0 0116.8 20z"],
    fog: ["M4 9h16", "M2.5 13h19", "M5 17h14"],
    rain: ["M6.5 15a4.5 4.5 0 01-.6-8.96A6 6 0 0117.6 8.1 3.8 3.8 0 0116.8 15z", "M8 18l-1 3.2", "M12.5 18l-1 3.2", "M17 18l-1 3.2"],
    snow: ["M6.5 15a4.5 4.5 0 01-.6-8.96A6 6 0 0117.6 8.1 3.8 3.8 0 0116.8 15z", "M8 18.6h.01", "M12.6 18.6h.01", "M17 18.6h.01", "M10.3 21.4h.01", "M14.8 21.4h.01"],
    storm: ["M6.5 14a4.5 4.5 0 01-.6-8.96A6 6 0 0117.6 7.1 3.8 3.8 0 0116.8 14z", "M13 13.5l-2.6 4.7h3.2L11.5 23"],
    up: ["M5 1.5l4 6.5H1z"],
    down: ["M5 8.5L1 2h8z"]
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

  // src/js/theme.js
  function applyTheme(mode) {
    document.documentElement.dataset.theme = mode;
    const btn = document.getElementById("theme-toggle");
    clear(btn);
    btn.appendChild(icon(mode === "dark" ? "sun" : "moon"));
  }
  function initTheme() {
    let mode;
    try {
      mode = localStorage.getItem("signal:theme");
    } catch {
    }
    if (mode !== "light" && mode !== "dark") {
      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      mode = prefersDark || IS_EVENING ? "dark" : "light";
    }
    applyTheme(mode);
    document.getElementById("theme-toggle").addEventListener("click", () => {
      const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      applyTheme(next);
      try {
        localStorage.setItem("signal:theme", next);
      } catch {
      }
    });
  }

  // src/js/chrome.js
  function initSpy() {
    const chips = new Map(
      [...document.querySelectorAll(".chip")].map((c) => [c.getAttribute("href").slice(1), c])
    );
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
      bar.style.width = (max > 0 ? window.scrollY / max * 100 : 0) + "%";
      ticking = false;
    };
    window.addEventListener("scroll", () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(paint);
      }
    }, { passive: true });
  }

  // src/js/layout.js
  var STORIES = 0;
  function countStories(n = 1) {
    STORIES += n;
  }
  function storyCount() {
    return STORIES;
  }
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
      if (o.metaStrong) {
        p.appendChild(el("b", null, o.metaStrong));
        p.appendChild(document.createTextNode(" \xB7 "));
      }
      p.appendChild(document.createTextNode(o.meta));
      a.appendChild(p);
    }
    if (o.thumb) {
      const img = el("img", "story-thumb");
      img.src = o.thumb;
      img.alt = "";
      img.loading = "lazy";
      img.width = 92;
      img.height = 68;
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
  function deadDesk(bodyEl, name) {
    clear(bodyEl);
    bodyEl.appendChild(el(
      "p",
      "desk-dead",
      `${name}\u306F\u672C\u65E5\u3001\u901A\u4FE1\u969C\u5BB3\u306E\u305F\u3081\u4F11\u8F09\u3057\u307E\u3059\u3002\u3042\u3059\u306E\u7248\u3067\u518D\u958B\u306E\u898B\u8FBC\u307F\u3067\u3059\u3002`
    ));
  }
  var BRIEF = /* @__PURE__ */ new Map();
  var BRIEF_ORDER = [
    ["domestic", "\u56FD\u5185"],
    ["world", "\u56FD\u969B"],
    ["attention", "\u6CE8\u76EE\u5EA6"],
    ["tech", "\u30C6\u30C3\u30AF"],
    ["net", "\u30CD\u30C3\u30C8"],
    ["gaming", "\u30B2\u30FC\u30E0"],
    ["anime", "\u30A2\u30CB\u30E1"],
    ["movies", "\u6620\u753B"],
    ["music", "\u97F3\u697D"],
    ["sports", "\u30B9\u30DD\u30FC\u30C4"]
  ];
  function brief(id, line) {
    BRIEF.set(id, line);
  }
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
    if (!any) list.appendChild(el("li", "brief-wait", "\u672C\u65E5\u306F\u96FB\u6CE2\u304C\u9759\u304B\u3067\u3059\u3002\u518D\u8AAD\u307F\u8FBC\u307F\u3067\u3082\u3046\u4E00\u5EA6\u304A\u8A66\u3057\u304F\u3060\u3055\u3044\u3002"));
  }

  // src/js/config.js
  var nhk = (cat) => "https://www3.nhk.or.jp/rss/news/" + cat + ".xml";
  var SRC = {
    domestic: nhk("cat0"),
    // NHK 主要
    world: nhk("cat6"),
    // NHK 国際
    sports: nhk("cat7"),
    // NHK スポーツ
    net: "https://b.hatena.ne.jp/hotentry.rss",
    // はてブ総合
    gaming: "https://www.4gamer.net/rss/index.xml",
    trends: "https://trends.google.co.jp/trending/rss?geo=JP",
    hn: "https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=12",
    coins: "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana&vs_currencies=jpy&include_24hr_change=true",
    anime: "https://api.jikan.moe/v4/seasons/now?sfw=true&limit=10",
    movies: "https://itunes.apple.com/jp/rss/topmovies/limit=10/json",
    music: "https://rss.applemarketingtools.com/api/v2/jp/music/most-played/10/songs.json"
  };
  var PROXIES = [
    (u) => "https://api.allorigins.win/raw?url=" + encodeURIComponent(u),
    (u) => "https://corsproxy.io/?url=" + encodeURIComponent(u)
  ];
  var FETCH_TIMEOUT_MS = 14e3;
  var CACHE_TTL_MS = 10 * 60 * 1e3;

  // src/js/net.js
  function cacheGet(key) {
    try {
      const hit = JSON.parse(localStorage.getItem("signal:" + key));
      if (hit && Date.now() - hit.t < CACHE_TTL_MS) return { fresh: true, j: hit.j };
      if (hit) return { fresh: false, j: hit.j };
    } catch {
    }
    return null;
  }
  function cacheSet(key, j) {
    try {
      localStorage.setItem("signal:" + key, JSON.stringify({ t: Date.now(), j }));
    } catch {
    }
  }
  async function fetchText(url) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) throw new Error("HTTP " + res.status);
      return await res.text();
    } finally {
      clearTimeout(timer);
    }
  }
  async function textViaAnyRoute(url, direct) {
    let lastErr = new Error("no route");
    const routes = direct ? [(u) => u, ...PROXIES] : [...PROXIES];
    for (const wrap of routes) {
      try {
        const text = await fetchText(wrap(url));
        if (text.length < 20) throw new Error("empty body");
        return text;
      } catch (err) {
        lastErr = err;
      }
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
      if (hit) return hit.j;
      throw err;
    }
  }

  // src/js/feed.js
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
      const media = it.getElementsByTagName("media:thumbnail")[0] || it.getElementsByTagName("media:content")[0] || it.getElementsByTagName("hatena:imageurl")[0];
      if (media) thumbnail = media.getAttribute("url") || media.textContent.trim();
      return {
        title: childText(it, ["title"]),
        link,
        description: childText(it, ["description", "summary"]),
        pubDate: childText(it, ["pubDate", "dc:date", "published", "updated"]),
        thumbnail,
        bookmarks: Number(childText(it, ["hatena:bookmarkcount"])) || 0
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
  async function ogImage(pageUrl) {
    const key = "og:" + pageUrl;
    const hit = cacheGet(key);
    if (hit) return hit.j;
    let src = null;
    try {
      const html = await textViaAnyRoute(pageUrl, false);
      const m = html.match(/property=["']og:image["'][^>]*content=["']([^"']+)["']/i) || html.match(/content=["']([^"']+)["'][^>]*property=["']og:image["']/i);
      src = m ? httpsUrl(m[1]) : null;
    } catch {
    }
    cacheSet(key, src);
    return src;
  }
  function lateThumb(row, pageUrl) {
    ogImage(pageUrl).then((src) => {
      if (!src || row.querySelector(".story-thumb")) return;
      const img = el("img", "story-thumb");
      img.src = src;
      img.alt = "";
      img.loading = "lazy";
      img.width = 92;
      img.height = 68;
      img.addEventListener("error", () => img.remove());
      row.appendChild(img);
    });
  }
  async function jaTranslate(text) {
    const key = "tr:" + text.slice(0, 120);
    const hit = cacheGet(key);
    if (hit) return hit.j;
    const url = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=ja&dt=t&q=" + encodeURIComponent(text.slice(0, 800));
    const j = JSON.parse(await fetchText(url));
    const out = (j[0] || []).map((seg) => seg && seg[0]).filter(Boolean).join("").trim();
    if (!out) throw new Error("empty translation");
    cacheSet(key, out);
    return out;
  }

  // src/js/desks/nhk-shared.js
  var domesticFeedP = getFeed(SRC.domestic);

  // src/js/desks/front.js
  async function fillFront() {
    const box = document.getElementById("front-lead");
    const items = await domesticFeedP;
    const lead = items[0];
    clear(box);
    const a = el("a");
    a.href = lead.link;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.appendChild(el("p", "lead-kicker", "\u4E00\u9762\u30C8\u30C3\u30D7 \xB7 " + DATE_LINE));
    a.appendChild(el("h2", "lead-title", plain(lead.title, 100)));
    const stand = plain(lead.description, 200);
    if (stand) a.appendChild(el("p", "lead-stand", stand));
    const when = lead.pubDate ? timeAgo(Date.parse(lead.pubDate)) : "";
    a.appendChild(el("p", "lead-meta", "NHK \u4E3B\u8981\u30CB\u30E5\u30FC\u30B9" + (when ? " \xB7 " + when : "")));
    box.appendChild(a);
    countStories();
    ogImage(lead.link).then((src) => {
      if (!src) return;
      const fig = el("figure", "lead-figure");
      const img = el("img");
      img.src = src;
      img.alt = "";
      img.loading = "eager";
      img.addEventListener("error", () => fig.remove());
      fig.appendChild(img);
      a.appendChild(fig);
    });
  }

  // src/js/desks/domestic.js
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
        meta: (i < 2 && it.description ? plain(it.description, 60) + " \xB7 " : "") + (it.pubDate ? timeAgo(Date.parse(it.pubDate)) : "")
      });
      grid.appendChild(row);
      if (i < 2) lateThumb(row, it.link);
    });
    body.appendChild(grid);
    if (items[0]) brief("domestic", plain(items[0].title, 60));
  }

  // src/js/desks/world.js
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
        metaStrong: "NHK\u56FD\u969B",
        meta: (i < 2 && it.description ? plain(it.description, 60) + " \xB7 " : "") + (it.pubDate ? timeAgo(Date.parse(it.pubDate)) : "")
      });
      grid.appendChild(row);
      if (i < 2) lateThumb(row, it.link);
    });
    body.appendChild(grid);
    if (items[0]) brief("world", plain(items[0].title, 60));
  }

  // src/js/desks/attention.js
  async function fillAttention() {
    const body = document.getElementById("body-attention");
    const d = new Date(Date.now() - 864e5);
    const url = "https://wikimedia.org/api/rest_v1/metrics/pageviews/top/ja.wikipedia/all-access/" + d.getUTCFullYear() + "/" + String(d.getUTCMonth() + 1).padStart(2, "0") + "/" + String(d.getUTCDate()).padStart(2, "0");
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
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.appendChild(el("span", "attn-rank", String(i + 1).padStart(2, "0")));
      a.appendChild(el("span", "attn-title", x.article.replace(/_/g, " ")));
      const reads = el("span", "attn-reads", compact.format(x.views));
      reads.appendChild(el("small", null, " \u95B2\u89A7"));
      a.appendChild(reads);
      const bar = el("span", "attn-bar");
      const fill = el("i");
      fill.style.width = Math.max(4, Math.round(x.views / max * 100)) + "%";
      bar.appendChild(fill);
      a.appendChild(bar);
      li.appendChild(a);
      ol.appendChild(li);
      countStories();
    });
    body.appendChild(ol);
    if (rows[0]) brief("attention", "\u300C" + rows[0].article.replace(/_/g, " ") + "\u300D\u306B\u4E00\u65E5\u3067" + compact.format(rows[0].views) + "\u95B2\u89A7");
  }

  // src/js/desks/tech.js
  async function fillTech() {
    const body = document.getElementById("body-tech");
    const j = await getJSON(SRC.hn);
    const hits = (j.hits || []).sort((a, b) => b.points - a.points).slice(0, 8);
    const titles = await Promise.all(hits.map((h) => jaTranslate(plain(h.title, 200)).catch(() => plain(h.title, 140))));
    clear(body);
    const grid = el("div", "stories");
    hits.forEach((h, i) => {
      const link = h.url || "https://news.ycombinator.com/item?id=" + h.objectID;
      grid.appendChild(storyRow({
        title: titles[i],
        tooltip: "\u539F\u984C: " + plain(h.title, 200),
        href: link,
        meta: (hostOf(link) ? hostOf(link) + " \xB7 " : "") + "\u30B3\u30E1\u30F3\u30C8" + compact.format(h.num_comments || 0) + "\u4EF6 \xB7 " + timeAgo(h.created_at_i * 1e3),
        score: compact.format(h.points || 0),
        scoreLabel: "\u70B9"
      }));
    });
    body.appendChild(grid);
    if (hits[0]) brief("tech", titles[0]);
  }

  // src/js/desks/netbuzz.js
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
        meta: plain(it.description, 60) || "\u3044\u307E\u65E5\u672C\u306E\u30CD\u30C3\u30C8\u3067\u8AAD\u307E\u308C\u3066\u3044\u307E\u3059",
        score: it.bookmarks ? compact.format(it.bookmarks) : "\u6025\u4E0A\u6607",
        scoreLabel: it.bookmarks ? "\u30D6\u30AF\u30DE" : ""
      }));
    });
    body.appendChild(grid);
    if (items[0]) brief("net", plain(items[0].title, 60));
  }

  // src/js/desks/markets.js
  function tile(label, value, changePct) {
    const box = el("div", "tile");
    box.appendChild(el("p", "tile-label", label));
    box.appendChild(el("p", "tile-value", value));
    const ch = el("p", "tile-change");
    if (changePct === null || changePct === void 0 || Number.isNaN(changePct)) {
      ch.classList.add("flat");
      ch.appendChild(document.createTextNode("\u2014"));
    } else {
      const dirUp = changePct >= 0;
      ch.classList.add(dirUp ? "up" : "down");
      ch.appendChild(icon(dirUp ? "up" : "down"));
      ch.appendChild(document.createTextNode(
        (dirUp ? "+" : "") + changePct.toFixed(changePct >= 10 || changePct <= -10 ? 1 : 2) + "%"
      ));
    }
    box.appendChild(ch);
    return box;
  }
  async function fillMarkets() {
    const body = document.getElementById("body-markets");
    const start = new Date(Date.now() - 5 * 864e5).toISOString().slice(0, 10);
    const end = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
    const fxUrl = `https://api.frankfurter.app/${start}..${end}?from=USD&to=JPY,EUR,GBP`;
    const [coins, fx] = await Promise.allSettled([getJSON(SRC.coins), getJSON(fxUrl)]);
    if (coins.status === "rejected" && fx.status === "rejected") throw coins.reason;
    clear(body);
    const grid = el("div", "tiles");
    if (coins.status === "fulfilled") {
      const c = coins.value;
      for (const [id, label] of [["bitcoin", "\u30D3\u30C3\u30C8\u30B3\u30A4\u30F3"], ["ethereum", "\u30A4\u30FC\u30B5\u30EA\u30A2\u30E0"], ["solana", "\u30BD\u30E9\u30CA"]]) {
        if (!c[id]) continue;
        grid.appendChild(tile(label, "\xA5" + money.format(c[id].jpy), c[id].jpy_24h_change));
      }
    }
    if (fx.status === "fulfilled") {
      const days = Object.keys(fx.value.rates).sort();
      const first = fx.value.rates[days[0]], last = fx.value.rates[days[days.length - 1]];
      const cross = (r, code) => r.JPY && r[code] ? r.JPY / r[code] : null;
      const pairs = [
        ["\u30C9\u30EB\u5186", last.JPY, first.JPY],
        ["\u30E6\u30FC\u30ED\u5186", cross(last, "EUR"), cross(first, "EUR")],
        ["\u30DD\u30F3\u30C9\u5186", cross(last, "GBP"), cross(first, "GBP")]
      ];
      for (const [label, now, before] of pairs) {
        if (!now) continue;
        const pct = before ? (now - before) / before * 100 : null;
        grid.appendChild(tile(label, now.toFixed(2) + "\u5186", pct));
      }
    }
    body.appendChild(grid);
    countStories(grid.children.length);
  }

  // src/js/desks/gaming.js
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
        meta: it.pubDate ? timeAgo(Date.parse(it.pubDate)) : ""
      }));
    });
    body.appendChild(grid);
    if (items[0]) brief("gaming", plain(items[0].title, 60));
  }

  // src/js/desks/anime.js
  async function fillAnime() {
    const body = document.getElementById("body-anime");
    const j = await getJSON(SRC.anime);
    const shows = (j.data || []).filter((a) => a.members).sort((a, b) => b.members - a.members).slice(0, 8);
    clear(body);
    const grid = el("div", "cards");
    shows.forEach((s) => {
      const a = el("a", "card");
      a.href = s.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      const src = httpsUrl(s.images && s.images.webp && s.images.webp.large_image_url) || httpsUrl(s.images && s.images.jpg && s.images.jpg.image_url);
      if (src) {
        const img = el("img");
        img.src = src;
        img.alt = "";
        img.loading = "lazy";
        a.appendChild(img);
      }
      a.appendChild(el("p", "card-title", plain(s.title_japanese || s.title, 50)));
      const meta = el("p", "card-meta");
      if (s.score) {
        meta.appendChild(el("b", null, "\u2605 " + s.score.toFixed(2)));
        meta.appendChild(document.createTextNode(" \xB7 "));
      }
      meta.appendChild(document.createTextNode(compact.format(s.members) + "\u4EBA\u8996\u8074"));
      a.appendChild(meta);
      grid.appendChild(a);
      countStories();
    });
    body.appendChild(grid);
    if (shows[0]) brief("anime", "\u300C" + plain(shows[0].title_japanese || shows[0].title, 40) + "\u300D\u304C\u4ECA\u671F\u9996\u4F4D \u2014 " + compact.format(shows[0].members) + "\u4EBA\u304C\u8996\u8074\u4E2D");
  }

  // src/js/desks/movies.js
  async function fillMovies() {
    const body = document.getElementById("body-movies");
    const j = await getJSON(SRC.movies);
    let entries = j.feed && j.feed.entry || [];
    if (!Array.isArray(entries)) entries = [entries];
    entries = entries.slice(0, 10);
    if (!entries.length) throw new Error("\u30C1\u30E3\u30FC\u30C8\u304C\u7A7A");
    clear(body);
    const ol = el("ol", "chart");
    entries.forEach((e, i) => {
      const li = document.createElement("li");
      const a = el("a");
      a.href = e.id && e.id.label || "#";
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.appendChild(el("span", "chart-rank", i + 1));
      const imgs = e["im:image"] || [];
      const art = httpsUrl(imgs.length ? imgs[imgs.length - 1].label : null);
      if (art) {
        const img = el("img");
        img.src = art;
        img.alt = "";
        img.loading = "lazy";
        img.width = 56;
        img.height = 56;
        a.appendChild(img);
      } else {
        a.appendChild(el("span"));
      }
      const t = el("span");
      t.appendChild(el("span", "chart-song", plain(e["im:name"] && e["im:name"].label, 50)));
      t.appendChild(document.createElement("br"));
      const sub = e["im:releaseDate"] && e["im:releaseDate"].attributes && e["im:releaseDate"].attributes.label || e.category && e.category.attributes && e.category.attributes.label || "";
      t.appendChild(el("span", "chart-artist", plain(sub, 40)));
      a.appendChild(t);
      li.appendChild(a);
      ol.appendChild(li);
      countStories();
    });
    body.appendChild(ol);
    brief("movies", "\u300C" + plain(entries[0]["im:name"] && entries[0]["im:name"].label, 40) + "\u300D\u304C\u30C1\u30E3\u30FC\u30C8\u9996\u4F4D");
  }

  // src/js/desks/music.js
  async function fillMusic() {
    const body = document.getElementById("body-music");
    const j = await getJSON(SRC.music);
    const songs = (j.feed && j.feed.results || []).slice(0, 10);
    if (!songs.length) throw new Error("\u30C1\u30E3\u30FC\u30C8\u304C\u7A7A");
    clear(body);
    const ol = el("ol", "chart");
    songs.forEach((s, i) => {
      const li = document.createElement("li");
      const a = el("a");
      a.href = s.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.appendChild(el("span", "chart-rank", i + 1));
      const art = httpsUrl(s.artworkUrl100);
      if (art) {
        const img = el("img");
        img.src = art;
        img.alt = "";
        img.loading = "lazy";
        img.width = 56;
        img.height = 56;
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
    brief("music", "\u300C" + plain(songs[0].name, 40) + "\u300D\uFF08" + plain(songs[0].artistName, 30) + "\uFF09\u304C\u9996\u4F4D");
  }

  // src/js/desks/sports.js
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
        metaStrong: "NHK\u30B9\u30DD\u30FC\u30C4",
        meta: it.pubDate ? timeAgo(Date.parse(it.pubDate)) : ""
      });
      grid.appendChild(row);
      if (i < 2) lateThumb(row, it.link);
    });
    body.appendChild(grid);
    if (items[0]) brief("sports", plain(items[0].title, 60));
  }

  // src/js/desks/sky.js
  var CITIES = [
    { name: "\u672D\u5E4C", lat: 43.06, lon: 141.35 },
    { name: "\u4ED9\u53F0", lat: 38.27, lon: 140.87 },
    { name: "\u6771\u4EAC", lat: 35.68, lon: 139.77 },
    { name: "\u91D1\u6CA2", lat: 36.56, lon: 136.66 },
    { name: "\u540D\u53E4\u5C4B", lat: 35.18, lon: 136.91 },
    { name: "\u5927\u962A", lat: 34.69, lon: 135.5 },
    { name: "\u5E83\u5CF6", lat: 34.39, lon: 132.46 },
    { name: "\u798F\u5CA1", lat: 33.59, lon: 130.4 },
    { name: "\u90A3\u8987", lat: 26.21, lon: 127.68 }
  ];
  function skyOf(code) {
    if (code === 0) return ["sun", "\u5FEB\u6674"];
    if (code <= 2) return ["partly", "\u6674\u308C\u6642\u3005\u66C7\u308A"];
    if (code === 3) return ["cloud", "\u66C7\u308A"];
    if (code <= 48) return ["fog", "\u9727"];
    if (code <= 57) return ["rain", "\u9727\u96E8"];
    if (code <= 67) return ["rain", "\u96E8"];
    if (code <= 77) return ["snow", "\u96EA"];
    if (code <= 82) return ["rain", "\u306B\u308F\u304B\u96E8"];
    if (code <= 86) return ["snow", "\u306B\u308F\u304B\u96EA"];
    return ["storm", "\u96F7\u96E8"];
  }
  async function fillSky() {
    const body = document.getElementById("body-sky");
    const url = "https://api.open-meteo.com/v1/forecast?latitude=" + CITIES.map((c) => c.lat).join(",") + "&longitude=" + CITIES.map((c) => c.lon).join(",") + "&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=Asia%2FTokyo&forecast_days=1";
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
      t.appendChild(el("span", "hi", Math.round(d.temperature_2m_max[0]) + "\xB0"));
      t.appendChild(document.createTextNode(" / "));
      t.appendChild(el("span", "lo", Math.round(d.temperature_2m_min[0]) + "\xB0"));
      cell.appendChild(t);
      grid.appendChild(cell);
    });
    body.appendChild(grid);
  }

  // src/js/desks/ticker.js
  async function fillTicker() {
    const track = document.getElementById("ticker-track");
    const items = (await getFeed(SRC.trends)).slice(0, 14);
    if (!items.length) throw new Error("\u96FB\u6CE2\u304C\u9759\u304B");
    clear(track);
    const words = items.map((it) => plain(it.title, 24));
    [...words, ...words].forEach((w, i) => {
      if (i > 0) track.appendChild(el("span", "ticker-sep", "\u25CF"));
      const wrap = el("span", "ticker-item");
      const a = el("a", null, w);
      a.href = "https://www.google.com/search?q=" + encodeURIComponent(w);
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      wrap.appendChild(a);
      track.appendChild(wrap);
    });
    track.style.setProperty("--wire-time", Math.max(40, words.length * 5) + "s");
  }

  // src/js/publish.js
  async function publish() {
    const desks = [
      ["\u4E00\u9762", "front-lead", fillFront],
      ["\u56FD\u5185\u9762", "body-domestic", fillDomestic],
      ["\u56FD\u969B\u9762", "body-world", fillWorld],
      ["\u6CE8\u76EE\u5EA6\u6307\u6570", "body-attention", fillAttention],
      ["\u30C6\u30AF\u30CE\u30ED\u30B8\u30FC\u9762", "body-tech", fillTech],
      ["\u30CD\u30C3\u30C8\u306E\u8A71\u984C\u9762", "body-net", fillNet],
      ["\u5E02\u5834\u9762", "body-markets", fillMarkets],
      ["\u30B2\u30FC\u30E0\u9762", "body-gaming", fillGaming],
      ["\u30A2\u30CB\u30E1\u9762", "body-anime", fillAnime],
      ["\u6620\u753B\u9762", "body-movies", fillMovies],
      ["\u97F3\u697D\u9762", "body-music", fillMusic],
      ["\u30B9\u30DD\u30FC\u30C4\u9762", "body-sports", fillSports],
      ["\u7A7A\u3082\u3088\u3046\u6B04", "body-sky", fillSky],
      ["\u96FB\u5149\u677F", "ticker-track", fillTicker]
    ];
    const results = await Promise.allSettled(desks.map(([, , fn]) => fn()));
    const missed = [];
    results.forEach((r, i) => {
      if (r.status === "rejected") {
        missed.push(desks[i][0]);
        const bodyEl = document.getElementById(desks[i][1]);
        if (desks[i][0] === "\u96FB\u5149\u677F") {
          clear(bodyEl);
          bodyEl.appendChild(el("span", "ticker-item", "\u672C\u65E5\u306E\u96FB\u6CE2\u306F\u9759\u304B\u3067\u3059\u3002"));
        } else if (bodyEl) {
          deadDesk(bodyEl, desks[i][0]);
        }
        console.warn("\u4F11\u8F09:", desks[i][0], r.reason);
      }
    });
    renderBrief();
    const hh = String(NOW.getHours()).padStart(2, "0");
    const mm = String(NOW.getMinutes()).padStart(2, "0");
    document.getElementById("colophon-status").textContent = `\u7B2C${money.format(EDITION_NO)}\u53F7 ${EDITION_NAME} \xB7 ${hh}\u6642${mm}\u5206 \u7D44\u7248 \xB7 13\u306E\u751F\u4FE1\u53F7\u304B\u3089${storyCount()}\u672C\u3092\u63B2\u8F09` + (missed.length ? ` \xB7 ${missed.join("\u30FB")}\u304C\u4F11\u8F09` : " \xB7 \u5168\u9762\u3001\u901A\u4FE1\u826F\u597D");
  }

  // src/js/main.js
  function init() {
    stampMasthead();
    initTheme();
    initSpy();
    initProgress();
    publish();
  }
  document.addEventListener("DOMContentLoaded", init);
})();
