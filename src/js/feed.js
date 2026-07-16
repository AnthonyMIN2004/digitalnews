/* ---------- RSS / Atom / RDF → 共通の形 ---------- */

import { el, httpsUrl } from "./dom.js";
import { cacheGet, cacheSet, textViaAnyRoute, fetchText } from "./net.js";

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

export async function getFeed(url) {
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

export async function ogImage(pageUrl) {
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

export function lateThumb(row, pageUrl) {
  ogImage(pageUrl).then((src) => {
    if (!src || row.querySelector(".story-thumb")) return;
    const img = el("img", "story-thumb");
    img.src = src; img.alt = ""; img.loading = "lazy";
    img.width = 92; img.height = 68;
    img.addEventListener("error", () => img.remove());
    row.appendChild(img);
  });
}

/* ---------- 海外面の自動和訳 ---------- */

export async function jaTranslate(text) {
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
