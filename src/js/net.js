import { PROXIES, FETCH_TIMEOUT_MS, CACHE_TTL_MS } from "./config.js";

export function cacheGet(key) {
  try {
    const hit = JSON.parse(localStorage.getItem("signal:" + key));
    if (hit && Date.now() - hit.t < CACHE_TTL_MS) return { fresh: true, j: hit.j };
    if (hit) return { fresh: false, j: hit.j };
  } catch { /* 紙庫なし */ }
  return null;
}

export function cacheSet(key, j) {
  try { localStorage.setItem("signal:" + key, JSON.stringify({ t: Date.now(), j })); }
  catch { /* 満杯でも刷り続ける */ }
}

export async function fetchText(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error("HTTP " + res.status);
    return await res.text();
  } finally { clearTimeout(timer); }
}

// 直接CORSが通らないソースはプロキシを順に試す
export async function textViaAnyRoute(url, direct) {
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

// キャッシュ優先。取得に失敗したら古いキャッシュでしのぐ
export async function getJSON(url, { direct = true } = {}) {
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
