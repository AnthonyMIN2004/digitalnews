/* ==========================================================================
   話題新聞 — app.js
   縦書き・右とじのデジタル新聞。8つの生きた通信網から自動組版し、
   StPageFlip（鏡像化）で和書方向にページをめくる。

   SECURITY LAW: 外部データに .innerHTML は一切使わない。ネット由来の
   文字列はすべて document.createElement + .textContent で束縛する。
   ========================================================================== */

"use strict";

/* ==========================================================================
   通信網（エンドポイント）
   ========================================================================== */

const nhk = (cat) => "https://www3.nhk.or.jp/rss/news/" + cat + ".xml";

const ENDPOINTS = {
  syuyo:   nhk("cat0"),   // 主要
  shakai:  nhk("cat1"),   // 社会
  bunka:   nhk("cat2"),   // 文化・エンタメ
  kagaku:  nhk("cat3"),   // 科学・医療
  seiji:   nhk("cat4"),   // 政治
  keizai:  nhk("cat5"),   // 経済
  kokusai: nhk("cat6"),   // 国際
  sports:  nhk("cat7"),   // スポーツ
  hatena:  "https://b.hatena.ne.jp/hotentry/it.rss",
  gamer:   "https://www.4gamer.net/rss/index.xml",
  trends:  "https://trends.google.co.jp/trending/rss?geo=JP",
  anime:   "https://api.jikan.moe/v4/seasons/now?limit=5",
};

const FETCH_TIMEOUT_MS = 14000;
const CACHE_TTL_MS = 15 * 60 * 1000;

const SECTION_NAMES = ["一面", "社会", "政治・国際", "経済", "科学・技術", "文化・芸能", "スポーツ", "終面"];
const KANJI_NO = ["一", "二", "三", "四", "五", "六", "七", "八"];

/* ==========================================================================
   小さな安全DOM部品
   ========================================================================== */

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

function clear(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

// 縦書き用テキスト束縛。1〜2桁の数字は縦中横（.tcy）にする。
function vtext(node, text) {
  const s = String(text ?? "");
  const re = /\d+/g;
  let last = 0, m;
  while ((m = re.exec(s))) {
    if (m.index > last) node.appendChild(document.createTextNode(s.slice(last, m.index)));
    if (m[0].length <= 2) node.appendChild(el("span", "tcy", m[0]));
    else node.appendChild(document.createTextNode(m[0]));
    last = m.index + m[0].length;
  }
  if (last < s.length) node.appendChild(document.createTextNode(s.slice(last)));
  return node;
}

function safeImageUrl(raw) {
  try {
    const url = new URL(String(raw));
    return url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

function asPlainText(raw, maxLen = 300) {
  const text = String(raw ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > maxLen ? text.slice(0, maxLen - 1) + "…" : text;
}

/* ==========================================================================
   通信（タイムアウト＋ローカル紙庫キャッシュ）
   ========================================================================== */

async function fetchRaw(url, options) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    if (!res.ok) throw new Error("HTTP " + res.status);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

function cacheGet(key, maxAge) {
  try {
    const hit = JSON.parse(localStorage.getItem("wadai:" + key));
    if (hit && Date.now() - hit.t < maxAge) return hit.j;
    if (hit) return { stale: true, j: hit.j };
  } catch { /* 紙庫なし */ }
  return null;
}

function cacheSet(key, j) {
  try {
    localStorage.setItem("wadai:" + key, JSON.stringify({ t: Date.now(), j }));
  } catch { /* 満杯でも進む */ }
}

async function fetchJson(url) {
  const hit = cacheGet(url, CACHE_TTL_MS);
  if (hit && !hit.stale) return hit;
  try {
    const j = await fetchRaw(url);
    cacheSet(url, j);
    return j;
  } catch (err) {
    if (hit && hit.stale) return hit.j;   // 障害時は古い版で発行
    throw err;
  }
}

/* ---------- RSS はブラウザ内で直接組版する（CORS 中継は2系統で冗長化） ---------- */

const PROXIES = [
  (u) => "https://api.allorigins.win/raw?url=" + encodeURIComponent(u),
  (u) => "https://corsproxy.io/?url=" + encodeURIComponent(u),
];

async function fetchTextViaProxy(url) {
  let lastErr = new Error("no proxy");
  for (const wrap of PROXIES) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
      const res = await fetch(wrap(url), { signal: controller.signal });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const text = await res.text();
      if (text.length < 50) throw new Error("empty body");
      return text;
    } catch (err) {
      lastErr = err;
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastErr;
}

function childText(item, names) {
  for (const name of names) {
    const els = item.getElementsByTagName(name);
    if (els.length && els[0].textContent.trim()) return els[0].textContent.trim();
  }
  return "";
}

// RSS 2.0 / RSS 1.0(RDF) / Atom を同じ形 {title,link,description,pubDate,thumbnail} に直す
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
    const enc = it.getElementsByTagName("enclosure")[0];
    const media = it.getElementsByTagName("media:thumbnail")[0] || it.getElementsByTagName("hatena:imageurl")[0];
    if (enc && enc.getAttribute("url")) thumbnail = enc.getAttribute("url");
    else if (media) thumbnail = media.getAttribute("url") || media.textContent.trim();
    return {
      title: childText(it, ["title"]),
      link,
      description: childText(it, ["description", "summary", "content:encoded", "content"]),
      pubDate: childText(it, ["pubDate", "dc:date", "published", "updated"]),
      thumbnail,
    };
  }).filter((it) => it.title);
}

async function fetchFeed(url) {
  const key = "feed:" + url;
  const hit = cacheGet(key, CACHE_TTL_MS);
  if (hit && !hit.stale) return hit;
  try {
    const items = parseFeed(await fetchTextViaProxy(url));
    if (!items.length) throw new Error("feed empty");
    cacheSet(key, items);
    return items;
  } catch (err) {
    if (hit && hit.stale) return hit.j;
    throw err;
  }
}

/* ==========================================================================
   日付・号数
   ========================================================================== */

const NOW = new Date();
const WD = "日月火水木金土"[NOW.getDay()];
const REIWA = NOW.getFullYear() - 2018;
const DATE_JA = `令和${REIWA}年${NOW.getMonth() + 1}月${NOW.getDate()}日（${WD}）`;
const EDITION = NOW.getHours() < 15 ? "朝刊" : "夕刊";
const GOU = Math.floor((NOW - new Date(2020, 0, 1)) / 86400000);   // 第◯号

/* ==========================================================================
   記事登録簿（ビューアで開くため）
   ========================================================================== */

const registry = new Map();
let nextId = 1;

// a = { sec, source, title, body, link, date, thumb, lang }
function reg(a) {
  const id = String(nextId++);
  registry.set(id, a);
  return id;
}

/* ==========================================================================
   紙面の組版部品
   ========================================================================== */

function feedArticle(item, secName, sourceName, bodyMax = 1000) {
  return {
    sec: secName,
    source: sourceName,
    title: asPlainText(item.title, 120),
    body: asPlainText(item.description, bodyMax),
    link: item.link || "",
    date: item.pubDate || "",
    thumb: safeImageUrl(item.thumbnail || (item.enclosure && item.enclosure.link)),
    lang: "ja",
  };
}

function kndNode(label, accent) {
  return el("span", "knd" + (accent ? " knd--accent" : ""), label);
}

// キーボードでも開けるようにする（Tab で辿り、Enter/Space で切り抜きを開く）
function pressable(node) {
  node.tabIndex = 0;
  node.setAttribute("role", "button");
  return node;
}

// kind: "top" | "mid" | "line"
function storyNode(article, kind, leadLen) {
  const id = reg(article);
  const node = pressable(el("article", "story story--" + kind));
  node.dataset.id = id;

  if (kind === "line") {
    vtext(node, article.title);
    return node;
  }

  const title = el("h3", "st-title");
  vtext(title, article.title);
  node.appendChild(title);

  if (article.body) {
    const lead = el("p", "st-lead");
    vtext(lead, asPlainText(article.body, leadLen));
    lead.appendChild(el("span", "st-more", "▶続きを読む"));
    node.appendChild(lead);
  }
  return node;
}

function deadNotice(bodyEl, name) {
  clear(bodyEl);
  bodyEl.appendChild(el("p", "p-dead", `${name}欄は通信障害のため本日休載します。`));
}

/* ==========================================================================
   各面の組版
   ========================================================================== */

async function fillFront() {
  const body = document.getElementById("body-front");
  const items = await fetchFeed(ENDPOINTS.syuyo);
  clear(body);

  const daiji = el("div", "daiji-block block-v");
  daiji.appendChild(el("h1", "daiji", "話題新聞"));
  const meta = el("p", "daiji-meta");
  vtext(meta, DATE_JA);
  meta.appendChild(document.createElement("br"));
  const gou = el("span", "gou");
  vtext(gou, `${EDITION} 第${GOU}号`);
  meta.appendChild(gou);
  meta.appendChild(document.createElement("br"));
  vtext(meta, "自動組版・追跡なし・入力不要");
  daiji.appendChild(meta);
  body.appendChild(daiji);

  if (items[0]) body.appendChild(storyNode(feedArticle(items[0], "一面", "NHK主要"), "top", 170));
  items.slice(1, 3).forEach((it) => body.appendChild(storyNode(feedArticle(it, "一面", "NHK主要"), "mid", 62)));
  items.slice(3, 7).forEach((it) => body.appendChild(storyNode(feedArticle(it, "一面", "NHK主要"), "line")));
}

async function fillTrends() {
  const box = document.getElementById("trends-items");
  const items = await fetchFeed(ENDPOINTS.trends);
  clear(box);
  const marks = "①②③④⑤⑥⑦⑧⑨⑩";
  items.slice(0, 10).forEach((it, i) => {
    const word = asPlainText(it.title, 24);
    const id = reg({
      sec: "検索急上昇",
      source: "Google トレンド 日本",
      title: word,
      body: "いま日本で検索が急増している言葉。配信元リンクから最新の検索結果を確認できます。",
      link: "https://www.google.com/search?q=" + encodeURIComponent(word),
      date: it.pubDate || "",
      thumb: null,
      lang: "ja",
    });
    const span = pressable(el("span", "trend"));
    span.dataset.id = id;
    span.appendChild(el("span", "trend-no", marks[i] || "・"));
    span.appendChild(document.createTextNode(word + "　"));
    box.appendChild(span);
  });
}

async function fillShakai() {
  const body = document.getElementById("body-shakai");
  const items = await fetchFeed(ENDPOINTS.shakai);
  clear(body);
  if (items[0]) body.appendChild(storyNode(feedArticle(items[0], "社会", "NHK社会"), "top", 150));
  items.slice(1, 3).forEach((it) => body.appendChild(storyNode(feedArticle(it, "社会", "NHK社会"), "mid", 58)));
  items.slice(3, 7).forEach((it) => body.appendChild(storyNode(feedArticle(it, "社会", "NHK社会"), "line")));
}

async function fillSeiji() {
  const body = document.getElementById("body-seiji");
  const [kokusai, seiji] = await Promise.all([
    fetchFeed(ENDPOINTS.kokusai),
    fetchFeed(ENDPOINTS.seiji),
  ]);
  clear(body);
  body.appendChild(kndNode("国際", true));
  if (kokusai[0]) body.appendChild(storyNode(feedArticle(kokusai[0], "国際", "NHK国際"), "top", 100));
  if (kokusai[1]) body.appendChild(storyNode(feedArticle(kokusai[1], "国際", "NHK国際"), "mid", 48));
  kokusai.slice(2, 4).forEach((it) => body.appendChild(storyNode(feedArticle(it, "国際", "NHK国際"), "line")));
  body.appendChild(kndNode("政治"));
  if (seiji[0]) body.appendChild(storyNode(feedArticle(seiji[0], "政治", "NHK政治"), "mid", 55));
  seiji.slice(1, 4).forEach((it) => body.appendChild(storyNode(feedArticle(it, "政治", "NHK政治"), "line")));
}

async function fillKeizai() {
  const body = document.getElementById("body-keizai");
  const items = await fetchFeed(ENDPOINTS.keizai);
  clear(body);
  if (items[0]) body.appendChild(storyNode(feedArticle(items[0], "経済", "NHK経済"), "top", 150));
  items.slice(1, 3).forEach((it) => body.appendChild(storyNode(feedArticle(it, "経済", "NHK経済"), "mid", 58)));
  items.slice(3, 7).forEach((it) => body.appendChild(storyNode(feedArticle(it, "経済", "NHK経済"), "line")));
}

async function fillTech() {
  const body = document.getElementById("body-tech");
  const [kagaku, hatena] = await Promise.all([
    fetchFeed(ENDPOINTS.kagaku),
    fetchFeed(ENDPOINTS.hatena),
  ]);
  clear(body);
  body.appendChild(kndNode("科学・医療"));
  if (kagaku[0]) body.appendChild(storyNode(feedArticle(kagaku[0], "科学・医療", "NHK科学"), "top", 100));
  if (kagaku[1]) body.appendChild(storyNode(feedArticle(kagaku[1], "科学・医療", "NHK科学"), "mid", 48));
  body.appendChild(kndNode("ネットの話題", true));
  hatena.slice(0, 5).forEach((it) => {
    let host = "";
    try { host = new URL(it.link).hostname.replace(/^www\./, ""); } catch { /* noop */ }
    const a = feedArticle(it, "ネットの話題", host || "はてなブックマーク", 800);
    const node = storyNode(a, "line");
    if (host) node.appendChild(el("span", "st-src", "（" + host + "）"));
    body.appendChild(node);
  });
}

async function fillBunka() {
  const body = document.getElementById("body-bunka");
  const [bunka, anime] = await Promise.all([
    fetchFeed(ENDPOINTS.bunka),
    fetchJson(ENDPOINTS.anime).then((j) => j.data || []).catch(() => []),
  ]);
  clear(body);
  if (bunka[0]) body.appendChild(storyNode(feedArticle(bunka[0], "文化・芸能", "NHK文化"), "top", 110));
  bunka.slice(1, 3).forEach((it) => body.appendChild(storyNode(feedArticle(it, "文化・芸能", "NHK文化"), "mid", 48)));

  if (anime.length) {
    body.appendChild(kndNode("今期アニメ勢望", true));
    anime.slice(0, 3).forEach((a) => {
      const title = asPlainText(a.title_japanese || a.title, 40);
      const score = a.score ? `評${a.score}` : "評価集計中";
      const fans = a.members ? `・${Math.round(a.members / 10000)}万人視聴` : "";
      const article = {
        sec: "今期アニメ",
        source: "MyAnimeList（Jikan）",
        title,
        body: asPlainText(a.synopsis, 900) || "あらすじ未着。",
        link: a.url || "",
        date: "",
        thumb: safeImageUrl(a.images && a.images.jpg && a.images.jpg.image_url),
        lang: "en",
      };
      const node = storyNode(article, "line");
      node.appendChild(el("span", "st-src", `（${score}${fans}）`));
      body.appendChild(node);
    });
  }
}

async function fillSports() {
  const body = document.getElementById("body-sports");
  const [sports, gamer] = await Promise.all([
    fetchFeed(ENDPOINTS.sports),
    fetchFeed(ENDPOINTS.gamer).catch(() => []),
  ]);
  clear(body);
  if (sports[0]) body.appendChild(storyNode(feedArticle(sports[0], "スポーツ", "NHKスポーツ"), "top", 110));
  if (sports[1]) body.appendChild(storyNode(feedArticle(sports[1], "スポーツ", "NHKスポーツ"), "mid", 48));
  sports.slice(2, 4).forEach((it) => body.appendChild(storyNode(feedArticle(it, "スポーツ", "NHKスポーツ"), "line")));
  if (gamer.length) {
    body.appendChild(kndNode("遊技（ゲーム）", true));
    gamer.slice(0, 4).forEach((it) => body.appendChild(storyNode(feedArticle(it, "ゲーム", "4Gamer"), "line")));
  }
}

/* ---------- 終面：天気・今日は何の日・暦 ---------- */

const CITIES = [
  { name: "札幌", lat: 43.06, lon: 141.35 },
  { name: "仙台", lat: 38.27, lon: 140.87 },
  { name: "東京", lat: 35.68, lon: 139.77 },
  { name: "名古屋", lat: 35.18, lon: 136.91 },
  { name: "大阪", lat: 34.69, lon: 135.5 },
  { name: "広島", lat: 34.39, lon: 132.46 },
  { name: "福岡", lat: 33.59, lon: 130.4 },
  { name: "那覇", lat: 26.21, lon: 127.68 },
];

function weatherMark(code) {
  if (code === 0) return ["☀", "快晴"];
  if (code <= 2) return ["🌤", "晴れ"];
  if (code === 3) return ["☁", "曇り"];
  if (code <= 48) return ["🌫", "霧"];
  if (code <= 57) return ["🌦", "霧雨"];
  if (code <= 67) return ["☂", "雨"];
  if (code <= 77) return ["☃", "雪"];
  if (code <= 82) return ["🌧", "にわか雨"];
  if (code <= 86) return ["🌨", "にわか雪"];
  return ["⚡", "雷雨"];
}

function moonAge() {
  const synodic = 29.530588853;
  const newMoon = Date.UTC(2000, 0, 6, 18, 14) / 86400000;
  const age = ((Date.now() / 86400000 - newMoon) % synodic + synodic) % synodic;
  return Math.round(age * 10) / 10;
}

function cleanWikitext(s) {
  return String(s)
    .replace(/^\*+:?\s*/, "")
    .replace(/<ref[^>]*\/>/g, "")
    .replace(/<ref[\s\S]*?<\/ref>/g, "")
    .replace(/\{\{JPN\}\}/g, "日本")
    .replace(/\{\{[^{}]*\}\}/g, "")
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]+)\]\]/g, "$1")
    .replace(/'{2,}/g, "")
    .replace(/<[^>]*>/g, "")
    .replace(/（\s*）|\(\s*\)/g, "")   // 国旗テンプレート除去で残る空括弧
    .replace(/\s+/g, " ")
    .trim();
}

function wikiSection(wikitext, name) {
  const m = wikitext.match(new RegExp("==\\s*" + name + "\\s*==\\n([\\s\\S]*?)\\n==[^=]"));
  if (!m) return [];
  return m[1].split("\n").filter((l) => l.startsWith("* ") || (l.startsWith("*") && !l.startsWith("*:")));
}

async function fillBack() {
  const body = document.getElementById("body-back");
  const pageName = `${NOW.getMonth() + 1}月${NOW.getDate()}日`;

  const latitudes = CITIES.map((c) => c.lat).join(",");
  const longitudes = CITIES.map((c) => c.lon).join(",");
  const weatherUrl =
    "https://api.open-meteo.com/v1/forecast?latitude=" + latitudes +
    "&longitude=" + longitudes +
    "&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset" +
    "&timezone=Asia%2FTokyo&forecast_days=1";
  const wikiUrl =
    "https://ja.wikipedia.org/w/api.php?action=parse&page=" + encodeURIComponent(pageName) +
    "&prop=wikitext&format=json&formatversion=2&origin=*";

  const [weatherRes, wikiRes] = await Promise.allSettled([fetchJson(weatherUrl), fetchJson(wikiUrl)]);
  clear(body);

  /* --- 全国の空（横書きブロック） --- */
  if (weatherRes.status === "fulfilled") {
    const list = Array.isArray(weatherRes.value) ? weatherRes.value : [weatherRes.value];
    const block = el("div", "weather");
    block.appendChild(el("p", "weather-title", "全国のきょうの空"));
    const table = document.createElement("table");
    CITIES.forEach((c, i) => {
      const d = list[i] && list[i].daily;
      if (!d) return;
      const [mark, label] = weatherMark(d.weather_code[0]);
      const tr = document.createElement("tr");
      tr.appendChild(el("td", null, c.name));
      tr.appendChild(el("td", "w-mark", mark));
      tr.appendChild(el("td", null, label));
      tr.appendChild(el("td", "w-hi", Math.round(d.temperature_2m_max[0]) + "°"));
      tr.appendChild(el("td", "w-lo", Math.round(d.temperature_2m_min[0]) + "°"));
      table.appendChild(tr);
    });
    block.appendChild(table);

    const tokyo = list[2] && list[2].daily;
    if (tokyo && tokyo.sunrise) {
      const rise = tokyo.sunrise[0].slice(11);
      const set = tokyo.sunset[0].slice(11);
      block.appendChild(el("p", "weather-note",
        `東京 日の出 ${rise}・日の入り ${set}／月齢 ${moonAge()}（Open-Meteo 実況）`));
    }
    body.appendChild(block);
  } else {
    body.appendChild(el("p", "p-dead", "気象欄は通信障害のため休載。"));
  }

  /* --- 今日は何の日・きょうの歴史（Wikipedia） --- */
  if (wikiRes.status === "fulfilled" && wikiRes.value.parse) {
    const wt = wikiRes.value.parse.wikitext;
    const wikiLink = "https://ja.wikipedia.org/wiki/" + encodeURIComponent(pageName);

    /* 短信様式：一つの流し込みブロックに項目を連ねて紙面を埋める */
    const kinenbi = wikiSection(wt, "記念日・年中行事")
      .map(cleanWikitext).filter((t) => t.length > 1).slice(0, 9);
    if (kinenbi.length) {
      body.appendChild(kndNode("今日は何の日", true));
      const run = el("p", "runbun");
      kinenbi.forEach((t, i) => {
        const id = reg({
          sec: "今日は何の日", source: "Wikipedia 日本語版",
          title: asPlainText(t, 60), body: `${pageName}の記念日のひとつ。「${t}」`,
          link: wikiLink, date: "", thumb: null, lang: "ja",
        });
        if (i > 0) run.appendChild(el("span", "run-sep", "／"));
        const span = pressable(document.createElement("span"));
        span.dataset.id = id;
        vtext(span, asPlainText(t.replace(/（日本）/g, ""), 30));
        run.appendChild(span);
      });
      body.appendChild(run);
    }

    const dekigoto = wikiSection(wt, "できごと").map(cleanWikitext).filter((t) => /^\d{3,4}年/.test(t));
    // 古今の出来事を均等に6件拾う
    const picks = [];
    for (let k = 0; k < 6 && dekigoto.length; k++) {
      picks.push(dekigoto[Math.min(dekigoto.length - 1, Math.floor((k / 5) * (dekigoto.length - 1)))]);
    }
    if (picks.length) {
      body.appendChild(kndNode("きょうの歴史"));
      const run = el("p", "runbun");
      [...new Set(picks)].forEach((t) => {
        const id = reg({
          sec: "きょうの歴史", source: "Wikipedia 日本語版",
          title: asPlainText(t, 80), body: t,
          link: wikiLink, date: "", thumb: null, lang: "ja",
        });
        const span = pressable(document.createElement("span"));
        span.dataset.id = id;
        span.appendChild(el("span", "run-mark", "◆"));
        vtext(span, asPlainText(t.replace(/^(\d{3,4}年)\s*-\s*/, "$1　"), 64));
        run.appendChild(span);
      });
      body.appendChild(run);
    }
  } else {
    body.appendChild(el("p", "p-dead", "暦欄は通信障害のため休載。"));
  }

  /* --- 編集後記 --- */
  body.appendChild(kndNode("編集後記"));
  const kouki = el("p", "runbun");
  vtext(kouki,
    "本日の紙面は八系統の通信網から届いた電文を、機械がひとりで選び、縦に組んだものである。" +
    "見出しの奥には必ず原文が待っている。気になる記事は指先でひらき、配信元まで足を運ばれたい。" +
    "あすも同じ刷りで、世の動きを右から左へ束ねてお届けする。（編集機）");
  body.appendChild(kouki);
}

/* ==========================================================================
   記事ビューア（切り抜き）＋ 翻訳
   ========================================================================== */

const trCache = new Map();

async function translate(text, from, to) {
  const key = from + ">" + to + ":" + text;
  if (trCache.has(key)) return trCache.get(key);
  const url =
    "https://translate.googleapis.com/translate_a/single?client=gtx&sl=" + from +
    "&tl=" + to + "&dt=t&q=" + encodeURIComponent(text.slice(0, 1600));
  const j = await fetchRaw(url);
  const out = (j[0] || []).map((seg) => seg && seg[0]).filter(Boolean).join("");
  trCache.set(key, out);
  return out;
}

let readerToken = 0;

function openReader(id) {
  const a = registry.get(id);
  if (!a) return;
  const token = ++readerToken;

  document.getElementById("reader-sec").textContent = a.sec;
  document.getElementById("reader-source").textContent = a.source;
  document.getElementById("reader-date").textContent = a.date ? a.date.slice(0, 16) : "";
  document.getElementById("reader-title").textContent = a.title;

  const thumb = document.getElementById("reader-thumb");
  if (a.thumb) { thumb.src = a.thumb; thumb.hidden = false; } else { thumb.hidden = true; thumb.removeAttribute("src"); }

  const link = document.getElementById("reader-link");
  link.href = a.link || "#";
  link.parentElement.hidden = !a.link;

  const bodyEl = document.getElementById("reader-body");
  const trHead = document.getElementById("reader-tr-head");
  const trBody = document.getElementById("reader-tr-body");

  document.getElementById("reader").hidden = false;
  document.body.style.overflow = "hidden";

  if (a.lang === "en") {
    /* 英語素材：本文は和訳、原文を下段に */
    bodyEl.textContent = "和訳中……";
    trHead.textContent = "原文 / Original (English)";
    trBody.textContent = a.body;
    translate(a.body, "en", "ja")
      .then((ja) => { if (token === readerToken) bodyEl.textContent = ja || a.body; })
      .catch(() => { if (token === readerToken) bodyEl.textContent = a.body; });
  } else {
    /* 日本語素材：原文の下に英訳 */
    bodyEl.textContent = a.body || "本欄は見出しのみの配信。全文は配信元リンクからどうぞ。";
    trHead.textContent = "English translation";
    trBody.textContent = "翻訳中……";
    translate(a.title + "\n" + (a.body || ""), "ja", "en")
      .then((en) => { if (token === readerToken) trBody.textContent = en || "（翻訳結果が空でした）"; })
      .catch(() => { if (token === readerToken) trBody.textContent = "翻訳サービスに接続できませんでした。"; });
  }
}

function closeReader() {
  document.getElementById("reader").hidden = true;
  document.body.style.overflow = "";
  readerToken++;
}

function wireReader() {
  document.getElementById("reader-close").addEventListener("click", closeReader);
  document.getElementById("reader-backdrop").addEventListener("click", closeReader);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeReader();
  });
  // 記事クリックはすべて委譲で拾う
  document.addEventListener("click", (e) => {
    if (Date.now() - lastSwipeAt < 350) return;
    const hit = e.target.closest("[data-id]");
    if (hit) openReader(hit.dataset.id);
  });
  // キーボード（Enter/Space）でも記事を開ける
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const hit = e.target.closest && e.target.closest("[data-id]");
    if (hit) { e.preventDefault(); openReader(hit.dataset.id); }
  });
}

/* ==========================================================================
   本のめくり（StPageFlip・鏡像・右とじ）
   ========================================================================== */

let pageFlip = null;
let lastSwipeAt = 0;

function initBook() {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  pageFlip = new St.PageFlip(document.getElementById("book"), {
    width: 480,
    height: 640,
    size: "stretch",
    minWidth: 200,
    maxWidth: 1400,            // 4Kモニタでも紙面が画面いっぱいに育つ
    minHeight: 260,            // 電話の横持ちでも舞台に収まる
    maxHeight: 1867,
    showCover: true,
    drawShadow: true,
    maxShadowOpacity: 0.38,
    flippingTime: reduceMotion ? 150 : 850,
    usePortrait: true,
    autoSize: true,
    useMouseEvents: false,     // 鏡像のため操作は自前で行う
    mobileScrollSupport: false,
  });
  pageFlip.loadFromHTML(document.querySelectorAll("#book .page"));
  pageFlip.on("flip", (e) => updateNav(e.data));
  // 見開き⇄単ページの切り替わり時もタブの点灯を組み直す
  pageFlip.on("changeOrientation", () => updateNav(pageFlip.getCurrentPageIndex()));
  updateNav(0);
}

function flipNext(corner) { if (pageFlip) pageFlip.flipNext(corner || "top"); }
function flipPrev(corner) { if (pageFlip) pageFlip.flipPrev(corner || "top"); }

function updateNav(idx) {
  document.getElementById("nav-pageno").textContent =
    `第${KANJI_NO[idx] || "?"}面 ・ ${SECTION_NAMES[idx] || ""}`;
  // 見開き表示中は左右2ページ分のタブを点灯（表紙・裏表紙・単ページ表示は単独）
  const spread = pageFlip && pageFlip.getOrientation() === "landscape" &&
    idx !== 0 && idx !== SECTION_NAMES.length - 1;
  document.querySelectorAll(".nav-tab").forEach((tab) => {
    const i = Number(tab.dataset.idx);
    tab.classList.toggle("is-active", i === idx || (spread && idx % 2 === 1 && i === idx + 1));
  });
  // タブ列が横に溢れる端末では、いま開いている面の札を必ず見せる
  const active = document.querySelector(".nav-tab.is-active");
  if (active) active.scrollIntoView({ block: "nearest", inline: "nearest" });
}

function buildTabs() {
  const box = document.getElementById("nav-tabs");
  // 右とじ：一面が右端に来るよう DOM は逆順で組む（横スクロールを自然に保つ）
  for (let i = SECTION_NAMES.length - 1; i >= 0; i--) {
    const tab = el("button", "nav-tab", SECTION_NAMES[i]);
    tab.type = "button";
    tab.dataset.idx = i;
    tab.addEventListener("click", () => pageFlip && pageFlip.flip(i, "top"));
    box.appendChild(tab);
  }
}

function wireInputs() {
  const cornerOf = (e) => (e.clientY > window.innerHeight / 2 ? "bottom" : "top");
  document.getElementById("hot-next").addEventListener("click", (e) => flipNext(cornerOf(e)));
  document.getElementById("hot-prev").addEventListener("click", (e) => flipPrev(cornerOf(e)));
  document.getElementById("btn-next").addEventListener("click", () => flipNext("bottom"));
  document.getElementById("btn-prev").addEventListener("click", () => flipPrev("bottom"));

  document.addEventListener("keydown", (e) => {
    if (!document.getElementById("reader").hidden) return;
    if (e.key === "ArrowLeft") flipNext("top");     // 和書：左＝進む
    if (e.key === "ArrowRight") flipPrev("top");
  });

  /* スワイプ（右へ払う＝ページをめくって進む） */
  let sx = 0, sy = 0, swiping = false;
  const stage = document.getElementById("stage");
  stage.addEventListener("pointerdown", (e) => { sx = e.clientX; sy = e.clientY; swiping = true; });
  stage.addEventListener("pointerup", (e) => {
    if (!swiping) return;
    swiping = false;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      lastSwipeAt = Date.now();
      if (dx > 0) flipNext(cornerOf(e)); else flipPrev(cornerOf(e));
    }
  });
}

/* ==========================================================================
   発行
   ========================================================================== */

function stampDates() {
  document.querySelectorAll(".foot-date").forEach((n) => { n.textContent = DATE_JA; });
  document.querySelectorAll(".p-head-date").forEach((n) => { n.textContent = `${DATE_JA} ${EDITION}`; });
}

async function publish() {
  const desks = [
    ["一面", fillFront], ["急上昇", fillTrends], ["社会", fillShakai],
    ["政治・国際", fillSeiji], ["経済", fillKeizai], ["科学・技術", fillTech],
    ["文化・芸能", fillBunka], ["スポーツ", fillSports], ["終面", fillBack],
  ];
  const results = await Promise.allSettled(desks.map(([, fn]) => fn()));

  const failed = [];
  results.forEach((r, i) => {
    if (r.status === "rejected") {
      failed.push(desks[i][0]);
      const bodyIds = {
        "一面": "body-front", "社会": "body-shakai", "政治・国際": "body-seiji",
        "経済": "body-keizai", "科学・技術": "body-tech", "文化・芸能": "body-bunka",
        "スポーツ": "body-sports", "終面": "body-back",
      };
      const bodyEl = document.getElementById(bodyIds[desks[i][0]] || "");
      if (bodyEl) deadNotice(bodyEl, desks[i][0]);
      console.warn("休載:", desks[i][0], r.reason);
    }
  });

  const status = document.getElementById("colophon-status");
  const hh = String(NOW.getHours()).padStart(2, "0");
  const mm = String(NOW.getMinutes()).padStart(2, "0");
  status.textContent = failed.length
    ? `${failed.join("・")}欄は通信障害のため休載（${hh}時${mm}分 発行）`
    : `本紙${registry.size}本の電文を自動組版。全欄、通信良好（${hh}時${mm}分 発行）`;
}

function init() {
  stampDates();
  buildTabs();
  initBook();
  wireInputs();
  wireReader();
  publish();
}

document.addEventListener("DOMContentLoaded", init);
