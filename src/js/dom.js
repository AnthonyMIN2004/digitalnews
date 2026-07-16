export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

export function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }

export function plain(raw, maxLen = 400) {
  const text = String(raw ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
  return text.length > maxLen ? text.slice(0, maxLen - 1) + "…" : text;
}

export function hostOf(url) {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return ""; }
}

export function httpsUrl(raw) {
  try {
    const u = new URL(String(raw).replace(/&amp;/g, "&"));
    return u.protocol === "https:" ? u.href : null;
  } catch { return null; }
}

export const compact = new Intl.NumberFormat("ja", { notation: "compact", maximumFractionDigits: 1 });
export const money = new Intl.NumberFormat("ja-JP", { maximumFractionDigits: 0 });

export function timeAgo(ms) {
  const s = Math.max(0, (Date.now() - ms) / 1000);
  if (s < 3600) return Math.max(1, Math.round(s / 60)) + "分前";
  if (s < 86400) return Math.round(s / 3600) + "時間前";
  return Math.round(s / 86400) + "日前";
}
