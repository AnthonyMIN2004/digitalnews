import { clear } from "./dom.js";
import { icon } from "./icons.js";
import { IS_EVENING } from "./edition.js";

function applyTheme(mode) {
  document.documentElement.dataset.theme = mode;
  const btn = document.getElementById("theme-toggle");
  clear(btn);
  btn.appendChild(icon(mode === "dark" ? "sun" : "moon"));
}

export function initTheme() {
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
