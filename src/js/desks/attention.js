/* ---------- 04 · 注目度指数 ---------- */

import { el, clear, compact } from "../dom.js";
import { getJSON } from "../net.js";
import { countStories, brief } from "../layout.js";

export async function fillAttention() {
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
    countStories();
  });
  body.appendChild(ol);
  if (rows[0]) brief("attention", "「" + rows[0].article.replace(/_/g, " ") +
    "」に一日で" + compact.format(rows[0].views) + "閲覧");
}
