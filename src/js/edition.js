/* ==========================================================================
   版の基本情報
   ========================================================================== */

import { money } from "./dom.js";

export const NOW = new Date();
export const EDITION_NO = Math.floor((NOW - new Date(2020, 0, 1)) / 86400000);
export const IS_EVENING = NOW.getHours() >= 17 || NOW.getHours() < 5;
export const EDITION_NAME = IS_EVENING ? "夕刊" : "朝刊";
export const REIWA = NOW.getFullYear() - 2018;
export const DATE_LINE = new Intl.DateTimeFormat("ja-JP", {
  year: "numeric", month: "long", day: "numeric", weekday: "short",
}).format(NOW) + "・令和" + REIWA + "年";

export function stampMasthead() {
  document.getElementById("m-date").textContent = DATE_LINE;
  document.getElementById("m-edition").textContent = EDITION_NAME;
  document.getElementById("m-no").textContent = "第" + money.format(EDITION_NO) + "号";
}
